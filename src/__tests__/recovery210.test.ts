import { describe, expect, it } from 'vitest';
import { validateBackupBytes } from '../../electron/libraryBackup';
import { LIBRARY_BACKUP_KEY, LIBRARY_KEY, LyricsLibrary, MAX_ENTRIES, normalizeCandidate, parseRecoverySource, salvageEntryObjects } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage, LibraryEntry } from '../services/lyrics/lyricsLibrary';

class Mem implements KeyValueStorage {
  data = new Map<string, string>();
  failKey: string | null = null;
  getItem(k: string): string | null { return this.data.get(k) ?? null; }
  setItem(k: string, v: string): void {
    if (this.failKey && k === this.failKey) throw new Error('QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string): void { this.data.delete(k); }
}
const entry = (id: string, over: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id, kind: 'txt', text: `lyrics for ${id}`, meta: { title: `Song ${id}`, artist: 'Artist' }, trackKeys: [], addedAt: 1000, ...over,
});
const stored = (...ids: string[]): string => JSON.stringify(ids.map((i) => entry(i)));

describe('2.1.0 recovery: reading damaged library text', () => {
  it('a library array cut off mid-entry yields every complete entry before the damage', () => {
    const full = stored('a', 'b', 'c');
    const cut = full.slice(0, full.length - 25); // inside the third entry
    expect(() => JSON.parse(cut)).toThrow();
    const found = salvageEntryObjects(cut) as LibraryEntry[];
    expect(found.map((e) => e.id)).toEqual(['a', 'b']);
  });
  it('braces, brackets and escaped quotes inside lyrics do not confuse the scanner', () => {
    const tricky = [entry('a', { text: 'a "quoted" } ] { [ line \\ end' }), entry('b', { trackKeys: ['k1', 'k2'] })];
    const cut = JSON.stringify(tricky).slice(0, -3);
    const found = salvageEntryObjects(cut) as LibraryEntry[];
    expect(found[0]?.text).toBe('a "quoted" } ] { [ line \\ end');
    expect(found).toHaveLength(1);
  });
  it('reads a NOCTURNE backup file, a stored array, and damaged versions of both', () => {
    const lib = new LyricsLibrary(null);
    lib.put(entry('a'));
    lib.put(entry('b'));
    const file = lib.exportJson();
    expect(parseRecoverySource(file)).toMatchObject({ ok: true, salvaged: false });
    expect(parseRecoverySource(stored('a'))).toMatchObject({ ok: true, salvaged: false });
    const cutFile = parseRecoverySource(file.slice(0, file.length - 30));
    expect(cutFile).toMatchObject({ ok: true, salvaged: true });
    if (cutFile.ok) expect(cutFile.candidates).toHaveLength(1);
  });
  it('refuses empty text, unrelated JSON and text with nothing readable', () => {
    for (const bad of ['', '{"format":"other","entries":[]}', '42', 'garbage', '[{"id":']) expect(parseRecoverySource(bad).ok, bad).toBe(false);
  });
});

describe('2.1.0 recovery: candidate validation', () => {
  it('rebuilds from known fields only, cleans strings and bounds sizes', () => {
    const hostile = { ...entry('x'), evil: 'drop me', __proto__: { polluted: true }, meta: { title: 'T\u0007it\nle', artist: 5, durationMs: 'nope', extra: 1 }, trackKeys: ['k', 'k', '', 'z'.repeat(401)], paceWpm: 99999 };
    const n = normalizeCandidate(hostile);
    expect(n).not.toBeNull();
    expect(n?.meta).toEqual({ title: 'T it le' });
    expect(n?.trackKeys).toEqual(['k']);
    expect(n).not.toHaveProperty('evil');
    expect(n?.paceWpm).toBeUndefined();
  });
  it('rejects oversized ids, blank lyrics and wrong shapes', () => {
    expect(normalizeCandidate(entry('x'.repeat(121)))).toBeNull();
    expect(normalizeCandidate(entry('x', { text: '   \n ' }))).toBeNull();
    expect(normalizeCandidate({ id: 'x' })).toBeNull();
    expect(normalizeCandidate(null)).toBeNull();
    expect(normalizeCandidate({ ...entry('x'), kind: 'mp3' })).toBeNull();
  });
});

describe('2.1.0 recovery: inspect and preview never change anything', () => {
  const corrupted = (): { s: Mem; lib: LyricsLibrary } => {
    const s = new Mem();
    const full = stored('a', 'b', 'c');
    s.data.set(LIBRARY_KEY, full.slice(0, full.length - 25));
    return { s, lib: new LyricsLibrary(s) };
  };
  it('corrupt library is set aside, listed as salvaged with its titles, and the live library stays empty', () => {
    const { s, lib } = corrupted();
    expect(lib.recoveredFromCorruption).toBe(true);
    const info = lib.inspectBackups();
    expect(info).toHaveLength(1);
    expect(info[0]).toMatchObject({ index: 0, status: 'salvaged', validEntries: 2 });
    expect(info[0]?.titles).toEqual(['Song a', 'Song b']);
    expect(lib.list()).toHaveLength(0);
    expect(s.data.has(LIBRARY_BACKUP_KEY)).toBe(true);
  });
  it('an unreadable copy is reported as unreadable, not hidden', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, '{{{{ not json');
    const lib = new LyricsLibrary(s);
    expect(lib.inspectBackups()).toEqual([{ index: 0, chars: 13, status: 'unreadable', validEntries: 0, invalidEntries: 0, titles: [] }]);
  });
  it('preview classifies new / already-present / invalid / duplicate-looking rows and mutates nothing', () => {
    const lib = new LyricsLibrary(new Mem());
    lib.put(entry('a'));
    lib.put(entry('same-text', { text: 'shared words' }));
    const before = JSON.stringify(lib.list());
    const raw = JSON.stringify([entry('a', { text: 'DIFFERENT' }), entry('n1'), entry('n2', { text: 'shared words' }), { id: 'bad' }]);
    const p = lib.previewRecovery(raw);
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p).toMatchObject({ total: 4, addable: 2, alreadyPresent: 1, invalid: 1, noRoom: 0, looksDuplicate: 1, salvaged: false });
    expect(p.rows.map((r) => r.status)).toEqual(['already-present', 'new', 'new', 'invalid']);
    expect(JSON.stringify(lib.list())).toBe(before);
  });
});

describe('2.1.0 recovery: safe merge', () => {
  it('adds only what is missing, never overwrites a healthy entry, and reports exact counts', () => {
    const s = new Mem();
    const lib = new LyricsLibrary(s);
    lib.put(entry('a', { text: 'MY ORIGINAL' }));
    const res = lib.mergeFrom(JSON.stringify([entry('a', { text: 'OLD COPY' }), entry('b'), entry('c')]));
    expect(res).toMatchObject({ ok: true, added: 2, alreadyPresent: 1, invalid: 0, noRoom: 0 });
    expect(lib.get('a')?.text).toBe('MY ORIGINAL');
    expect(lib.list().map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(new LyricsLibrary(s).list().map((e) => e.id)).toEqual(['a', 'b', 'c']); // persisted
  });
  it('the whole recovery is ONE undo step', () => {
    const lib = new LyricsLibrary(new Mem());
    lib.put(entry('a'));
    lib.mergeFrom(JSON.stringify([entry('b'), entry('c'), entry('d')]));
    expect(lib.list()).toHaveLength(4);
    expect(lib.canUndo()).toBe(true);
    expect(lib.undoLastChange()).toEqual({ ok: true });
    expect(lib.list().map((e) => e.id)).toEqual(['a']);
  });
  it('undo is available after recovering into an EMPTY library (nothing stored yet)', () => {
    const lib = new LyricsLibrary(new Mem());
    expect(lib.mergeFrom(stored('x', 'y'))).toMatchObject({ ok: true, added: 2, canUndo: true });
    expect(lib.undoLastChange()).toEqual({ ok: true });
    expect(lib.list()).toHaveLength(0);
  });
  it('after a corruption event, recovering from the set-aside copy works and Undo returns to the readable state, not to unreadable text', () => {
    const s = new Mem();
    const full = stored('a', 'b', 'c');
    s.data.set(LIBRARY_KEY, full.slice(0, full.length - 25));
    const lib = new LyricsLibrary(s);
    const raw = lib.backupText(0);
    expect(raw).not.toBeNull();
    const res = lib.mergeFrom(raw ?? '');
    expect(res).toMatchObject({ ok: true, added: 2, canUndo: true });
    expect(lib.list().map((e) => e.id)).toEqual(['a', 'b']);
    expect(lib.undoLastChange()).toEqual({ ok: true });
    expect(lib.list()).toHaveLength(0);
    expect(lib.backupText(0)).toBe(raw); // the set-aside copy is never consumed
  });
  it('does not move a track association that already points at an existing entry', () => {
    const lib = new LyricsLibrary(new Mem());
    lib.put(entry('mine'));
    lib.associate('mine', 'song-key');
    const res = lib.mergeFrom(JSON.stringify([entry('old', { trackKeys: ['song-key', 'other-key'] })]));
    expect(res).toMatchObject({ ok: true, added: 1, keysSkipped: 1 });
    expect(lib.get('mine')?.trackKeys).toEqual(['song-key']);
    expect(lib.get('old')?.trackKeys).toEqual(['other-key']);
  });
  it('entries beyond the 200 limit that were cut at load can be recovered once there is room, and the rest are reported', () => {
    const s = new Mem();
    const ids = Array.from({ length: MAX_ENTRIES + 5 }, (_, i) => `e${i}`);
    s.data.set(LIBRARY_KEY, stored(...ids));
    const lib = new LyricsLibrary(s);
    expect(lib.list()).toHaveLength(MAX_ENTRIES);
    expect(lib.recoveredFromCorruption).toBe(true);
    const raw = lib.backupText(0) ?? '';
    expect(lib.mergeFrom(raw)).toMatchObject({ ok: true, added: 0, noRoom: 5 }); // full: nothing lost, nothing added
    for (let i = 0; i < 10; i++) lib.remove(`e${i}`);
    expect(lib.mergeFrom(raw)).toMatchObject({ ok: true, added: 10, noRoom: 5 });
    // Candidates are taken in file order: the ten entries deleted just now come back first, so the five overflow ones still have no room.
    expect(lib.get('e0')).toBeDefined();
    expect(lib.get('e9')).toBeDefined();
    expect(lib.get('e200')).toBeUndefined();
    expect(lib.list()).toHaveLength(MAX_ENTRIES);
  });
  it('a failed write changes nothing and is reported', () => {
    const s = new Mem();
    const lib = new LyricsLibrary(s);
    lib.put(entry('a'));
    s.failKey = LIBRARY_KEY;
    const res = lib.mergeFrom(stored('b'));
    expect(res.ok).toBe(false);
    expect(lib.list().map((e) => e.id)).toEqual(['a']);
    s.failKey = null;
    expect(new LyricsLibrary(s).list().map((e) => e.id)).toEqual(['a']);
  });
  it('is refused while saving is write-protected', () => {
    const s = new Mem();
    s.data.set(LIBRARY_BACKUP_KEY, '{old');
    s.data.set(LIBRARY_KEY, '{new');
    const set = s.setItem.bind(s);
    s.setItem = (k, v): void => { if (k.startsWith(LIBRARY_BACKUP_KEY)) throw new Error('Quota'); set(k, v); };
    const lib = new LyricsLibrary(s);
    expect(lib.writeProtected).toBe(true);
    expect(lib.mergeFrom(stored('b')).ok).toBe(false);
    expect(s.data.get(LIBRARY_KEY)).toBe('{new');
  });
  it('input that is not library data changes nothing', () => {
    const lib = new LyricsLibrary(new Mem());
    lib.put(entry('a'));
    for (const bad of ['', 'nope', '{"format":"x","entries":[]}']) expect(lib.mergeFrom(bad).ok).toBe(false);
    expect(lib.list()).toHaveLength(1);
  });
  it('nothing addable is a successful no-op that does not create an undo step', () => {
    const lib = new LyricsLibrary(new Mem());
    lib.put(entry('a'));
    expect(lib.canUndo()).toBe(false);
    expect(lib.mergeFrom(stored('a'))).toMatchObject({ ok: true, added: 0, alreadyPresent: 1 });
    expect(lib.canUndo()).toBe(false);
  });
});

describe('2.1.0 recovery: keeping a copy permanently', () => {
  it('exportBackupCopy produces a file the backup validator and the library both accept, with only valid entries', () => {
    const s = new Mem();
    const full = stored('a', 'b', 'c');
    s.data.set(LIBRARY_KEY, full.slice(0, full.length - 25));
    const lib = new LyricsLibrary(s);
    const json = lib.exportBackupCopy(0, 5000);
    expect(json).not.toBeNull();
    const checked = validateBackupBytes(new TextEncoder().encode(json ?? ''));
    expect(checked.ok).toBe(true);
    const fresh = new LyricsLibrary(null);
    expect(fresh.importJson(json ?? '')).toEqual({ ok: true, added: 2, skipped: 0 });
  });
  it('returns null for an unreadable copy and for a missing index', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, '{{{{');
    const lib = new LyricsLibrary(s);
    expect(lib.exportBackupCopy(0)).toBeNull();
    expect(lib.exportBackupCopy(5)).toBeNull();
    expect(lib.backupText(5)).toBeNull();
  });
});
