import type { LyricsDocument, LyricsKind, LyricsMeta } from '../../types/lyrics';
import { trackKeyOf } from './trackMatcher';

/** Minimal storage seam (localStorage in the app, a Map in tests). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  /** Optional: used only to free the (redundant) undo snapshot when space is needed to protect unreadable data. */
  removeItem?(key: string): void;
}

export const LIBRARY_KEY = 'nocturne.lyricsLibrary.v1';
/** Where unreadable library data is preserved (1.9.2) instead of being overwritten by the next save. */
export const LIBRARY_BACKUP_KEY = 'nocturne.lyricsLibrary.v1.corrupt';
/** 2.0.3: older unreadable copies are rotated here (newest first: LIBRARY_BACKUP_KEY, then .1 ... .4; 2.2.0 keeps five) instead of being overwritten. */
export const LIBRARY_BACKUP_SLOTS = 5;
/** 2.2.0: a new unreadable copy is written and read back here BEFORE any older copy is shifted, so a failed rotation never loses a valid backup. */
export const LIBRARY_BACKUP_STAGING_KEY = 'nocturne.lyricsLibrary.v1.corrupt.staging';
export const libraryBackupKey = (slot: number): string => (slot === 0 ? LIBRARY_BACKUP_KEY : `${LIBRARY_BACKUP_KEY}.${slot}`);
/** One-step undo: the library exactly as it was before the last change (2.0.1). */
export const LIBRARY_PREV_KEY = 'nocturne.lyricsLibrary.v1.prev';
export const MAX_META_CHARS = 200;
export const EXPORT_FORMAT = 'nocturne-lyrics-library';
export const MAX_ENTRIES = 200;
export const MAX_TOTAL_CHARS = 1_500_000;
const PROTECTED_MESSAGE = 'Saving is paused: the stored library could not be read and could not be copied aside, so it is left untouched. Restart NOCTURNE; nothing has been deleted.';

export interface LibraryEntry {
  id: string;
  kind: LyricsKind;
  text: string;
  meta: LyricsMeta;
  paceWpm?: number;
  /** Track keys the user explicitly associated with this entry (always auto-used). */
  trackKeys: string[];
  addedAt: number;
}

function isEntry(v: unknown): v is LibraryEntry {
  if (typeof v !== 'object' || v === null) return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.id === 'string' &&
    (e.kind === 'lrc' || e.kind === 'txt') &&
    typeof e.text === 'string' &&
    typeof e.meta === 'object' &&
    e.meta !== null &&
    Array.isArray(e.trackKeys) &&
    e.trackKeys.every((k) => typeof k === 'string')
  );
}

// ---- Recovery (2.1.0) -------------------------------------------------------------------------------------------------

const MAX_ID_CHARS = 120;
const MAX_TRACK_KEYS = 50;
const MAX_TRACK_KEY_CHARS = 400;
const MAX_CANDIDATES = 2000;
const MAX_RECOVERY_CHARS = 4 * 1024 * 1024;

export type RecoveryStatus = 'new' | 'already-present' | 'invalid' | 'no-room';

export interface RecoveryRow {
  id: string;
  title: string;
  artist: string;
  kind: LyricsKind | null;
  chars: number;
  status: RecoveryStatus;
  /** True when a DIFFERENT entry already holds identical lyrics (same kind and text). Still addable; flagged for review. */
  looksDuplicate: boolean;
}

export interface RecoveryPreview {
  ok: true;
  /** True when the text was not valid JSON and entries were pulled from its readable part. */
  salvaged: boolean;
  total: number;
  rows: RecoveryRow[];
  addable: number;
  alreadyPresent: number;
  invalid: number;
  noRoom: number;
  looksDuplicate: number;
}

export interface BackupInfo {
  /** Position in listBackups() (0 = newest). */
  index: number;
  chars: number;
  status: 'readable' | 'salvaged' | 'unreadable';
  validEntries: number;
  invalidEntries: number;
  /** Up to five titles, so the user can recognise what the copy contains. */
  titles: string[];
}

export type MergeResult =
  | { ok: true; added: number; alreadyPresent: number; invalid: number; noRoom: number; looksDuplicate: number; keysSkipped: number; canUndo: boolean }
  | { ok: false; error: string };

const stripControls = (v: string): string =>
  // eslint-disable-next-line no-control-regex
  v.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();

/**
 * Validates one untrusted candidate and rebuilds it from known fields only (unknown fields are dropped, strings are
 * bounded and cleaned). Returns null when it cannot be a usable library entry.
 */
export function normalizeCandidate(v: unknown, now = Date.now()): LibraryEntry | null {
  if (!isEntry(v)) return null;
  if (!v.id || v.id.length > MAX_ID_CHARS) return null;
  if (v.text.trim().length === 0 || v.text.length > MAX_TOTAL_CHARS) return null;
  const m = v.meta as Record<string, unknown>;
  const field = (k: string): string | undefined => (typeof m[k] === 'string' ? stripControls(m[k] as string).slice(0, MAX_META_CHARS) || undefined : undefined);
  const meta: LyricsMeta = { title: field('title'), artist: field('artist'), album: field('album') };
  const d = m.durationMs;
  if (typeof d === 'number' && Number.isFinite(d) && d >= 1000 && d <= 24 * 3600 * 1000) meta.durationMs = Math.round(d);
  const trackKeys = [...new Set(v.trackKeys.filter((k) => k.length > 0 && k.length <= MAX_TRACK_KEY_CHARS))].slice(0, MAX_TRACK_KEYS);
  const entry: LibraryEntry = { id: v.id, kind: v.kind, text: v.text, meta, trackKeys, addedAt: typeof v.addedAt === 'number' && Number.isFinite(v.addedAt) && v.addedAt > 0 ? v.addedAt : now };
  if (typeof v.paceWpm === 'number' && Number.isFinite(v.paceWpm) && v.paceWpm >= 20 && v.paceWpm <= 1000) entry.paceWpm = v.paceWpm;
  return entry;
}

/**
 * Pulls every complete top-level entry object out of library text that is no longer valid JSON (typically cut off by a
 * crash or a full disk). Each object is parsed on its own, so a damaged tail never hides the readable entries before it.
 */
export function salvageEntryObjects(raw: string): unknown[] {
  let start = -1;
  if (raw.trimStart().startsWith('{')) {
    const m = /"entries"\s*:\s*\[/.exec(raw);
    if (m) start = m.index + m[0].length - 1;
  } else {
    start = raw.indexOf('[');
  }
  if (start < 0) return [];
  const out: unknown[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let objStart = -1;
  for (let p = start; p < raw.length && out.length < MAX_CANDIDATES; p++) {
    const c = raw[p];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '[') depth++;
    else if (c === '{') {
      depth++;
      if (depth === 2) objStart = p;
    } else if (c === '}') {
      if (depth === 2 && objStart >= 0) {
        try {
          out.push(JSON.parse(raw.slice(objStart, p + 1)));
        } catch {
          /* a damaged object: skip it, keep scanning */
        }
        objStart = -1;
      }
      depth--;
    } else if (c === ']') {
      depth--;
      if (depth <= 0) break;
    }
  }
  return out;
}

/** Reads candidate entries from a stored library array, a NOCTURNE backup file, or damaged text of either kind. */
export function parseRecoverySource(raw: string): { ok: true; candidates: unknown[]; salvaged: boolean } | { ok: false; error: string } {
  if (typeof raw !== 'string' || raw.length === 0) return { ok: false, error: 'There is no data to read.' };
  if (raw.length > MAX_RECOVERY_CHARS) return { ok: false, error: 'This copy is too large to read safely.' };
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) return { ok: true, candidates: parsed.slice(0, MAX_CANDIDATES), salvaged: false };
    if (typeof parsed === 'object' && parsed !== null) {
      const doc = parsed as { format?: unknown; entries?: unknown };
      if (doc.format === EXPORT_FORMAT && Array.isArray(doc.entries)) return { ok: true, candidates: doc.entries.slice(0, MAX_CANDIDATES), salvaged: false };
    }
    return { ok: false, error: 'This is not NOCTURNE library data.' };
  } catch {
    const candidates = salvageEntryObjects(raw);
    return candidates.length > 0 ? { ok: true, candidates, salvaged: true } : { ok: false, error: 'Nothing readable could be found in this copy.' };
  }
}

/**
 * 2.2.0: a library snapshot (undo state) is acceptable only when it is a JSON array in which EVERY element is a valid entry and
 * the entry limit is respected. Partial or damaged text is never stored as, or restored from, an undo snapshot.
 */
export function isValidSnapshot(text: string | null | undefined): boolean {
  if (typeof text !== 'string' || text.length === 0) return false;
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) && parsed.length <= MAX_ENTRIES && parsed.every(isEntry);
  } catch {
    return false;
  }
}

/** User-imported lyrics kept on this machine only (never transmitted). Tolerates corrupt/unavailable storage. */
export class LyricsLibrary {
  private entries: LibraryEntry[] = [];

  constructor(private readonly storage: KeyValueStorage | null) {
    this.load();
  }

  /** True when stored data could not be read (or exceeded the entry limit) and was set aside under LIBRARY_BACKUP_KEY. */
  recoveredFromCorruption = false;
  /**
   * True when unreadable stored data could NOT be set aside (storage full/unavailable). Saving is then refused so the
   * original bytes in storage are never overwritten: nothing is silently discarded (2.0.2).
   */
  writeProtected = false;
  /** The exact string last written (or read), used as the undo snapshot before the next write. */
  private lastSerialized: string | null = null;

  private load(): void {
    let raw: string | null | undefined;
    try {
      raw = this.storage?.getItem(LIBRARY_KEY);
      if (!raw) return;
      // Only a fully valid library may become the undo snapshot (2.2.0); unreadable text is preserved as a backup instead.
      this.lastSerialized = isValidSnapshot(raw) ? raw : null;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('not an array');
      const valid = parsed.filter(isEntry);
      this.entries = valid.slice(0, MAX_ENTRIES);
      // Some entries unreadable, or more than the limit (the extra ones would otherwise vanish on the next save):
      // keep the original so nothing is lost silently.
      if (valid.length !== parsed.length || valid.length > MAX_ENTRIES) this.backupCorrupt(raw);
    } catch {
      this.entries = [];
      if (raw) this.backupCorrupt(raw);
    }
  }

  /**
   * Sets unreadable data aside. 2.0.3: a second corruption event rotates the previous backup down a slot instead of
   * overwriting it, so up to LIBRARY_BACKUP_SLOTS distinct copies stay recoverable. If rotation cannot preserve the
   * older copy, nothing is overwritten and the library becomes write-protected (the raw data stays where it is).
   */
  private backupCorrupt(raw: string): void {
    this.recoveredFromCorruption = true;
    if (!this.storage) return;
    const st = this.storage;
    const slots = (): string[] => {
      const out: string[] = [];
      for (let i = 0; i < LIBRARY_BACKUP_SLOTS; i++) out.push(st.getItem(libraryBackupKey(i)) ?? '');
      return out;
    };
    /** Writes `value` as the newest copy. Older copies shift down only after `value` is already safe in staging. */
    const rotateIn = (value: string): void => {
      for (let slot = LIBRARY_BACKUP_SLOTS - 2; slot >= 0; slot--) {
        const v = st.getItem(libraryBackupKey(slot));
        if (!v) continue;
        st.setItem(libraryBackupKey(slot + 1), v);
        if (st.getItem(libraryBackupKey(slot + 1)) !== v) throw new Error('backup rotation could not be verified');
      }
      st.setItem(LIBRARY_BACKUP_KEY, value);
      if (st.getItem(LIBRARY_BACKUP_KEY) !== value) throw new Error('backup could not be verified');
    };
    const attempt = (): boolean => {
      try {
        if (slots().includes(raw)) return true; // identical copy already preserved in a real slot
        if (!st.removeItem) {
          // Without removeItem there is no staging area: fall back to rotating, which still verifies each step.
          rotateIn(raw);
          return true;
        }
        // A copy left in staging by an interrupted rotation is promoted before anything new is staged.
        const pending = st.getItem(LIBRARY_BACKUP_STAGING_KEY);
        if (pending && !slots().includes(pending)) rotateIn(pending);
        if (pending) st.removeItem(LIBRARY_BACKUP_STAGING_KEY);
        if (pending === raw) return true; // it was the interrupted copy of this very data, now promoted
        st.setItem(LIBRARY_BACKUP_STAGING_KEY, raw);
        if (st.getItem(LIBRARY_BACKUP_STAGING_KEY) !== raw) throw new Error('staging could not be verified');
        rotateIn(raw);
        st.removeItem(LIBRARY_BACKUP_STAGING_KEY);
        return true;
      } catch {
        return false;
      }
    };
    if (attempt()) return;
    try {
      this.storage.removeItem?.(LIBRARY_PREV_KEY); // the undo snapshot is redundant; free space and retry once
    } catch {
      /* ignore */
    }
    if (attempt()) return;
    // Could not preserve it anywhere else, so it must stay exactly where it is.
    this.writeProtected = true;
  }

  /** Preserved unreadable copies, newest first (empty slots skipped). */
  listBackups(): string[] {
    const out: string[] = [];
    const keys = [LIBRARY_BACKUP_STAGING_KEY, ...Array.from({ length: LIBRARY_BACKUP_SLOTS }, (_, i) => libraryBackupKey(i))];
    for (const key of keys) {
      try {
        const v = this.storage?.getItem(key);
        if (v && !out.includes(v)) out.push(v); // a copy interrupted mid-rotation sits in staging: still recoverable
      } catch {
        /* unreadable storage */
      }
    }
    return out;
  }

  private save(): boolean {
    if (this.writeProtected) return false;
    try {
      const next = JSON.stringify(this.entries);
      if (this.lastSerialized !== next) {
        try {
          if (isValidSnapshot(this.lastSerialized)) this.storage?.setItem(LIBRARY_PREV_KEY, this.lastSerialized as string); // best effort; never blocks the real write
          else this.storage?.removeItem?.(LIBRARY_PREV_KEY); // never keep a stale or unreadable snapshot that Undo could apply
        } catch {
          /* quota: the undo step is simply unavailable */
        }
      }
      this.storage?.setItem(LIBRARY_KEY, next);
      this.lastSerialized = next;
      return true;
    } catch {
      return false;
    }
  }

  /** True when a previous library state is available to restore. */
  canUndo(): boolean {
    try {
      return isValidSnapshot(this.storage?.getItem(LIBRARY_PREV_KEY));
    } catch {
      return false;
    }
  }

  /** Restores the library as it was before the last change. Calling it again redoes. Never applies unreadable data. */
  undoLastChange(): { ok: true } | { ok: false; error: string } {
    let raw: string | null | undefined;
    try {
      raw = this.storage?.getItem(LIBRARY_PREV_KEY);
    } catch {
      raw = null;
    }
    if (!raw) return { ok: false, error: 'There is nothing to undo.' };
    // Validated again before restoring (2.2.0): every entry must be readable, otherwise the current library is left alone.
    if (!isValidSnapshot(raw)) return { ok: false, error: 'The previous library state is unreadable, so nothing was changed.' };
    const parsed = JSON.parse(raw) as unknown[];
    const prev = this.entries;
    this.entries = parsed.filter(isEntry).slice(0, MAX_ENTRIES);
    if (!this.save()) {
      this.entries = prev;
      return { ok: false, error: 'The change could not be undone on this device.' };
    }
    return { ok: true };
  }

  list(): readonly LibraryEntry[] {
    return this.entries;
  }

  get(id: string): LibraryEntry | undefined {
    return this.entries.find((e) => e.id === id);
  }

  /** Adds or updates (same id). Returns an error string when the library is full or storage fails. */
  put(entry: LibraryEntry): { ok: true } | { ok: false; error: string } {
    const next = this.entries.filter((e) => e.id !== entry.id);
    next.push(entry);
    if (next.length > MAX_ENTRIES) return { ok: false, error: `The lyrics library is full (${MAX_ENTRIES} entries).` };
    if (next.reduce((n, e) => n + e.text.length, 0) > MAX_TOTAL_CHARS) return { ok: false, error: 'The lyrics library is full.' };
    const prev = this.entries;
    this.entries = next;
    if (!this.save()) {
      this.entries = prev;
      return { ok: false, error: this.writeProtected ? PROTECTED_MESSAGE : 'Lyrics could not be saved on this device.' };
    }
    return { ok: true };
  }

  /** Points a track key at one entry. Rolled back (and reported) when it cannot be persisted. */
  associate(id: string, trackKey: string): { ok: true } | { ok: false; error: string } {
    const e = this.get(id);
    if (!e) return { ok: false, error: 'That entry no longer exists.' };
    if (e.trackKeys.includes(trackKey)) return { ok: true };
    const before = this.entries.map((x) => ({ x, keys: x.trackKeys }));
    // A track key points at one entry only.
    for (const other of this.entries) other.trackKeys = other.trackKeys.filter((k) => k !== trackKey);
    e.trackKeys = [...e.trackKeys, trackKey];
    if (!this.save()) {
      for (const b of before) b.x.trackKeys = b.keys;
      return { ok: false, error: this.writeProtected ? PROTECTED_MESSAGE : 'The change could not be saved on this device.' };
    }
    return { ok: true };
  }

  /** Removes an entry. Rolled back (and reported) when the change cannot be persisted, so the screen never disagrees with storage. */
  remove(id: string): { ok: true } | { ok: false; error: string } {
    const prev = this.entries;
    this.entries = this.entries.filter((e) => e.id !== id);
    if (!this.save()) {
      this.entries = prev;
      return { ok: false, error: this.writeProtected ? PROTECTED_MESSAGE : 'The entry could not be removed on this device.' };
    }
    return { ok: true };
  }

  /** Case-insensitive search over title, artist, album and the entry's own text-free metadata. */
  search(query: string): LibraryEntry[] {
    const q = query.trim().toLowerCase();
    if (!q) return [...this.entries];
    return this.entries.filter((e) => {
      const m = e.meta as Record<string, unknown>;
      return ['title', 'artist', 'album'].some((f) => typeof m[f] === 'string' && (m[f] as string).toLowerCase().includes(q));
    });
  }

  /** An existing entry with identical lyrics text and kind, if any (duplicate detection for imports). */
  findDuplicate(kind: LyricsKind, text: string): LibraryEntry | undefined {
    const norm = (t: string): string => t.replace(/\r\n/g, '\n').trim();
    const target = norm(text);
    return this.entries.find((e) => e.kind === kind && norm(e.text) === target);
  }

  /** Serialises the library for backup. Contains the user's imported lyrics; stays on the user's disk. */
  exportJson(now = Date.now()): string {
    return JSON.stringify({ format: EXPORT_FORMAT, version: 1, exportedAt: now, entries: this.entries });
  }

  /**
   * Merges entries from an export. Invalid entries are skipped; entries with an id that already exists are skipped
   * (never overwrites); capacity limits still apply. Returns counts so the UI can report honestly.
   */
  importJson(json: string): { ok: true; added: number; skipped: number } | { ok: false; error: string } {
    let parsed: unknown;
    try {
      parsed = JSON.parse(json);
    } catch {
      return { ok: false, error: 'This is not a NOCTURNE library file.' };
    }
    const doc = parsed as { format?: unknown; entries?: unknown };
    if (typeof parsed !== 'object' || parsed === null || doc.format !== EXPORT_FORMAT || !Array.isArray(doc.entries)) {
      return { ok: false, error: 'This is not a NOCTURNE library file.' };
    }
    let added = 0;
    let skipped = 0;
    for (const candidate of doc.entries as unknown[]) {
      if (!isEntry(candidate) || this.get(candidate.id)) {
        skipped++;
        continue;
      }
      if (this.put({ ...candidate, trackKeys: [] }).ok) {
        added++;
        for (const k of candidate.trackKeys) this.associate(candidate.id, k);
      } else skipped++;
    }
    return { ok: true, added, skipped };
  }

  /**
   * Edits an entry's metadata only: the lyrics text, kind, timing and explicit track associations are untouched.
   * Rejects (without changing anything) empty titles, over-long values, an invalid duration, or a change that would make
   * this entry the same song as another entry (resolve that as a duplicate instead).
   */
  updateMeta(id: string, patch: { title: string; artist?: string; album?: string; durationMs?: number | null }): { ok: true } | { ok: false; error: string } {
    const entry = this.get(id);
    if (!entry) return { ok: false, error: 'That entry no longer exists.' };
    // eslint-disable-next-line no-control-regex
    const clean = (v: string | undefined): string | undefined => (v === undefined ? undefined : v.replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim() || undefined);
    const title = clean(patch.title);
    const artist = clean(patch.artist);
    const album = clean(patch.album);
    if (!title) return { ok: false, error: 'Enter a song title.' };
    for (const v of [title, artist, album]) if (v && v.length > MAX_META_CHARS) return { ok: false, error: `Keep each field under ${MAX_META_CHARS} characters.` };
    let durationMs: number | undefined;
    if (patch.durationMs !== undefined && patch.durationMs !== null) {
      if (!Number.isFinite(patch.durationMs) || patch.durationMs < 1000 || patch.durationMs > 24 * 3600 * 1000) return { ok: false, error: 'Duration must be between 1 second and 24 hours.' };
      durationMs = Math.round(patch.durationMs);
    }
    const key = trackKeyOf({ title, artist, album });
    const clash = key ? this.entries.find((e) => e.id !== id && trackKeyOf(e.meta) === key) : undefined;
    if (clash) return { ok: false, error: 'Another entry is already the same song. Resolve the duplicate instead.' };
    const prevMeta = entry.meta;
    entry.meta = { title, artist, album, durationMs };
    if (!this.save()) {
      entry.meta = prevMeta;
      return { ok: false, error: 'The change could not be saved on this device.' };
    }
    return { ok: true };
  }

  /**
   * Keeps one entry and removes the others, moving their explicit track associations onto the kept entry. Refuses
   * unknown ids and a keep id that is also in the removal list. One undo step restores everything.
   */
  resolveDuplicates(keepId: string, removeIds: readonly string[]): { ok: true; removed: number } | { ok: false; error: string } {
    const keep = this.get(keepId);
    const drop = new Set(removeIds);
    if (!keep) return { ok: false, error: 'The entry to keep no longer exists.' };
    if (drop.size === 0 || drop.has(keepId)) return { ok: false, error: 'Choose at least one other entry to remove.' };
    const victims = this.entries.filter((e) => drop.has(e.id));
    if (victims.length !== drop.size) return { ok: false, error: 'One of the entries no longer exists.' };
    const prev = this.entries;
    const prevKeys = keep.trackKeys;
    const merged = new Set(keep.trackKeys);
    for (const v of victims) for (const k of v.trackKeys) merged.add(k);
    keep.trackKeys = [...merged];
    this.entries = this.entries.filter((e) => !drop.has(e.id));
    if (!this.save()) {
      this.entries = prev;
      keep.trackKeys = prevKeys;
      return { ok: false, error: 'The change could not be saved on this device.' };
    }
    return { ok: true, removed: victims.length };
  }

  // ---- Recovery (2.1.0) ---------------------------------------------------------------------------------------------
  // Nothing below replaces the current library or deletes data. Recovery only ADDS entries whose ids are not present, in one
  // all-or-nothing write that is one Undo step. Unreadable copies are never removed by these methods.

  /** Classifies every candidate in `raw` against the current library without changing anything. */
  private planRecovery(raw: string): { ok: true; salvaged: boolean; rows: RecoveryRow[]; additions: LibraryEntry[] } | { ok: false; error: string } {
    const src = parseRecoverySource(raw);
    if (!src.ok) return src;
    const seen = new Set(this.entries.map((e) => e.id));
    let count = this.entries.length;
    let chars = this.entries.reduce((n, e) => n + e.text.length, 0);
    const rows: RecoveryRow[] = [];
    const additions: LibraryEntry[] = [];
    const norm = (t: string): string => t.replace(/\r\n/g, '\n').trim();
    for (const c of src.candidates) {
      const entry = normalizeCandidate(c);
      if (!entry) {
        const o = (typeof c === 'object' && c !== null ? c : {}) as Record<string, unknown>;
        const meta = (typeof o.meta === 'object' && o.meta !== null ? o.meta : {}) as Record<string, unknown>;
        rows.push({ id: typeof o.id === 'string' ? o.id.slice(0, MAX_ID_CHARS) : '', title: typeof meta.title === 'string' ? stripControls(meta.title).slice(0, MAX_META_CHARS) : '', artist: '', kind: null, chars: typeof o.text === 'string' ? o.text.length : 0, status: 'invalid', looksDuplicate: false });
        continue;
      }
      const row: RecoveryRow = { id: entry.id, title: entry.meta.title ?? '', artist: entry.meta.artist ?? '', kind: entry.kind, chars: entry.text.length, status: 'new', looksDuplicate: false };
      if (seen.has(entry.id)) row.status = 'already-present';
      else if (count + 1 > MAX_ENTRIES || chars + entry.text.length > MAX_TOTAL_CHARS) row.status = 'no-room';
      else {
        const t = norm(entry.text);
        row.looksDuplicate = this.entries.some((e) => e.kind === entry.kind && norm(e.text) === t) || additions.some((e) => e.kind === entry.kind && norm(e.text) === t);
        seen.add(entry.id);
        count++;
        chars += entry.text.length;
        additions.push(entry);
      }
      rows.push(row);
    }
    return { ok: true, salvaged: src.salvaged, rows, additions };
  }

  /** What recovering from `raw` would do, row by row. Pure: the library is not touched. */
  previewRecovery(raw: string): RecoveryPreview | { ok: false; error: string } {
    const plan = this.planRecovery(raw);
    if (!plan.ok) return plan;
    const count = (s: RecoveryStatus): number => plan.rows.filter((r) => r.status === s).length;
    return {
      ok: true,
      salvaged: plan.salvaged,
      total: plan.rows.length,
      rows: plan.rows,
      addable: count('new'),
      alreadyPresent: count('already-present'),
      invalid: count('invalid'),
      noRoom: count('no-room'),
      looksDuplicate: plan.rows.filter((r) => r.looksDuplicate).length,
    };
  }

  /**
   * Adds the recoverable entries from `raw` (all of them, or only `selectedIds`) in ONE write (one Undo step). Existing entries are never changed, and a track
   * association that already points at an existing entry is NOT moved onto a recovered one. If the write fails, the library
   * is exactly as it was and an error is returned.
   */
  mergeFrom(raw: string, selectedIds?: ReadonlySet<string>): MergeResult {
    const plan = this.planRecovery(raw);
    if (!plan.ok) return plan;
    const count = (s: RecoveryStatus): number => plan.rows.filter((r) => r.status === s).length;
    const summary = { alreadyPresent: count('already-present'), invalid: count('invalid'), noRoom: count('no-room'), looksDuplicate: plan.rows.filter((r) => r.looksDuplicate).length };
    // 2.2.0: the user may pick which recoverable entries to restore. Selection only narrows the set; it can never add more.
    const chosen = selectedIds ? plan.additions.filter((e) => selectedIds.has(e.id)) : plan.additions;
    if (chosen.length === 0) return { ok: true, added: 0, keysSkipped: 0, canUndo: this.canUndo(), ...summary };
    if (this.writeProtected) return { ok: false, error: PROTECTED_MESSAGE };
    const claimed = new Set(this.entries.flatMap((e) => e.trackKeys));
    let keysSkipped = 0;
    const additions = chosen.map((e) => {
      const keep: string[] = [];
      for (const k of e.trackKeys) {
        if (claimed.has(k)) keysSkipped++;
        else {
          claimed.add(k);
          keep.push(k);
        }
      }
      return { ...e, trackKeys: keep };
    });
    const prev = this.entries;
    const prevSerialized = this.lastSerialized;
    // The undo snapshot must be the library the user is looking at now (not unreadable text kept in storage).
    this.lastSerialized = JSON.stringify(prev);
    this.entries = [...prev, ...additions];
    if (!this.save()) {
      this.entries = prev;
      this.lastSerialized = prevSerialized;
      return { ok: false, error: 'The recovered lyrics could not be saved on this device. Nothing was changed.' };
    }
    return { ok: true, added: additions.length, keysSkipped, canUndo: this.canUndo(), ...summary };
  }

  /** Describes each preserved unreadable copy so the user can choose what to inspect. Newest first. */
  inspectBackups(): BackupInfo[] {
    return this.listBackups().map((raw, index) => {
      const src = parseRecoverySource(raw);
      if (!src.ok) return { index, chars: raw.length, status: 'unreadable' as const, validEntries: 0, invalidEntries: 0, titles: [] };
      const valid = src.candidates.map((c) => normalizeCandidate(c)).filter((e): e is LibraryEntry => e !== null);
      return {
        index,
        chars: raw.length,
        status: valid.length === 0 ? ('unreadable' as const) : src.salvaged ? ('salvaged' as const) : ('readable' as const),
        validEntries: valid.length,
        invalidEntries: src.candidates.length - valid.length,
        titles: valid.slice(0, 5).map((e) => e.meta.title ?? 'Untitled'),
      };
    });
  }

  /** The raw text of one preserved copy (index as in inspectBackups), or null. Used to preview, merge, or save a copy. */
  backupText(index: number): string | null {
    return this.listBackups()[index] ?? null;
  }

  /** A clean NOCTURNE backup file containing only the valid entries found in a preserved copy, for saving it permanently. */
  exportBackupCopy(index: number, now = Date.now()): string | null {
    const raw = this.backupText(index);
    if (raw === null) return null;
    const src = parseRecoverySource(raw);
    if (!src.ok) return null;
    const entries = src.candidates.map((c) => normalizeCandidate(c, now)).filter((e): e is LibraryEntry => e !== null);
    return entries.length === 0 ? null : JSON.stringify({ format: EXPORT_FORMAT, version: 1, exportedAt: now, entries });
  }

  toDocument(entry: LibraryEntry, providerId: string): LyricsDocument {
    return { id: entry.id, providerId, kind: entry.kind, text: entry.text, meta: entry.meta, paceWpm: entry.paceWpm };
  }
}

let counter = 0;
export function newEntryId(now = Date.now()): string {
  counter = (counter + 1) % 1_000_000;
  return `lyr-${now.toString(36)}-${counter.toString(36)}`;
}
