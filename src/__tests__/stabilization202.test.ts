import { describe, expect, it } from 'vitest';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LIBRARY_BACKUP_KEY, LIBRARY_KEY, LIBRARY_PREV_KEY, LyricsLibrary, MAX_ENTRIES } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage, LibraryEntry } from '../services/lyrics/lyricsLibrary';
import { validateBackupBytes } from '../../electron/libraryBackup';
import { tempPathFor, writeFileAtomic } from '../../electron/atomicWrite';
import type { AtomicFileHandle, AtomicFs } from '../../electron/atomicWrite';
import { containsPathLikeText, hasForbiddenControlChars, parseDiagnosticsSaveRequest } from '../../electron/diagnosticsExport';
import { buildDiagnostics, reportToText } from '../services/diagnosticsReport';
import type { DiagnosticsInput } from '../services/diagnosticsReport';
import { EMPTY_SNAPSHOT } from '../services/media/mediaTracker';
import { PlaybackClock, DURATION_SLACK_MS, LOST_MS } from '../engine/playbackClock';
import { buildFromLrc, buildFromPlainText } from '../services/timeline/lyricsToTimeline';
import { parseLrc } from '../services/lyrics/lrcParser';

/** localStorage stand-in that can fail on demand (quota, unavailable) so persistence failure paths are really exercised. */
class FaultyStorage implements KeyValueStorage {
  data = new Map<string, string>();
  sets = 0;
  failSet: (key: string, nth: number) => boolean = () => false;
  failGet = false;
  getItem(key: string): string | null {
    if (this.failGet) throw new Error('storage unavailable');
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.sets++;
    if (this.failSet(key, this.sets)) throw new Error('QuotaExceededError');
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

const entry = (id: string, over: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id,
  kind: 'txt',
  text: `lyrics for ${id}`,
  meta: { title: `Song ${id}`, artist: 'Artist' },
  trackKeys: [],
  addedAt: 1,
  ...over,
});

const seeded = (ids: string[]): { storage: FaultyStorage; lib: LyricsLibrary } => {
  const storage = new FaultyStorage();
  const lib = new LyricsLibrary(storage);
  for (const id of ids) expect(lib.put(entry(id)).ok).toBe(true);
  return { storage, lib };
};

describe('library 2.0.2: failed and interrupted writes never lose or corrupt saved lyrics', () => {
  it('a quota failure on put keeps the previous persisted and in-memory state', () => {
    const { storage, lib } = seeded(['a']);
    const before = storage.data.get(LIBRARY_KEY);
    storage.failSet = (k) => k === LIBRARY_KEY;
    const res = lib.put(entry('b'));
    expect(res.ok).toBe(false);
    expect(lib.list().map((e) => e.id)).toEqual(['a']);
    expect(storage.data.get(LIBRARY_KEY)).toBe(before);
    expect(new LyricsLibrary(storage).list().map((e) => e.id)).toEqual(['a']);
  });

  it('an interruption between the undo snapshot and the main write leaves a consistent, reloadable library', () => {
    const { storage, lib } = seeded(['a']);
    storage.failSet = (k) => k === LIBRARY_KEY;
    lib.put(entry('b'));
    storage.failSet = () => false;
    const reloaded = new LyricsLibrary(storage);
    expect(reloaded.list().map((e) => e.id)).toEqual(['a']);
    expect(reloaded.recoveredFromCorruption).toBe(false);
    expect(reloaded.put(entry('c')).ok).toBe(true);
  });

  it('a restore that runs out of room part-way reports exactly what was saved and what was skipped', () => {
    const { storage, lib } = seeded([]);
    const incoming = new LyricsLibrary(null);
    for (const id of ['1', '2', '3', '4', '5']) incoming.put(entry(id));
    storage.sets = 0;
    storage.failSet = (_k, nth) => nth > 6; // three entries (snapshot + main write each) fit, then the quota is hit
    const res = lib.importJson(incoming.exportJson());
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.added + res.skipped).toBe(5);
      expect(res.added).toBeGreaterThan(0);
      expect(res.skipped).toBeGreaterThan(0);
      storage.failSet = () => false;
      expect(new LyricsLibrary(storage).list()).toHaveLength(res.added);
    }
  });

  it('remove() that cannot be persisted is rolled back and reported, so the screen never disagrees with storage', () => {
    const { storage, lib } = seeded(['a', 'b']);
    storage.failSet = (k) => k === LIBRARY_KEY;
    const res = lib.remove('a');
    expect(res.ok).toBe(false);
    expect(lib.list().map((e) => e.id)).toEqual(['a', 'b']);
    storage.failSet = () => false;
    expect(lib.remove('a').ok).toBe(true);
    expect(new LyricsLibrary(storage).list().map((e) => e.id)).toEqual(['b']);
  });

  it('associate() that cannot be persisted restores every entry\'s track keys', () => {
    const { storage, lib } = seeded(['a', 'b']);
    expect(lib.associate('a', 'key-1').ok).toBe(true);
    storage.failSet = (k) => k === LIBRARY_KEY;
    const res = lib.associate('b', 'key-1'); // would also steal key-1 from a
    expect(res.ok).toBe(false);
    expect(lib.get('a')?.trackKeys).toEqual(['key-1']);
    expect(lib.get('b')?.trackKeys).toEqual([]);
    expect(lib.associate('missing', 'k').ok).toBe(false);
  });

  it('updateMeta() and undo that cannot be persisted change nothing', () => {
    const { storage, lib } = seeded(['a']);
    storage.failSet = (k) => k === LIBRARY_KEY;
    expect(lib.updateMeta('a', { title: 'Renamed' }).ok).toBe(false);
    expect(lib.get('a')?.meta.title).toBe('Song a');
    storage.failSet = () => false;
    expect(lib.put(entry('b')).ok).toBe(true);
    storage.failSet = (k) => k === LIBRARY_KEY;
    expect(lib.undoLastChange().ok).toBe(false);
    expect(lib.list().map((e) => e.id)).toEqual(['a', 'b']);
  });

  it('unavailable storage never throws: the library is empty and saving reports failure', () => {
    const storage = new FaultyStorage();
    storage.failGet = true;
    storage.failSet = () => true;
    const lib = new LyricsLibrary(storage);
    expect(lib.list()).toEqual([]);
    expect(lib.put(entry('a')).ok).toBe(false);
    expect(lib.canUndo()).toBe(false);
  });
});

describe('library 2.0.2: unreadable stored data is always preserved', () => {
  const corruptRaw = '[{"id":"x","kind":"txt","text":"precious words"';

  it('sets malformed JSON aside, starts empty, and later saves never touch the set-aside copy', () => {
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, corruptRaw);
    const lib = new LyricsLibrary(storage);
    expect(lib.recoveredFromCorruption).toBe(true);
    expect(lib.writeProtected).toBe(false);
    expect(storage.data.get(LIBRARY_BACKUP_KEY)).toBe(corruptRaw);
    expect(lib.put(entry('new')).ok).toBe(true);
    expect(storage.data.get(LIBRARY_BACKUP_KEY)).toBe(corruptRaw);
  });

  it.each([['an object', '{"a":1}'], ['a string', '"hello"'], ['null', 'null'], ['a number', '42']])('treats JSON that is %s as unreadable and keeps the original', (_n, raw) => {
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, raw);
    const lib = new LyricsLibrary(storage);
    expect(lib.list()).toEqual([]);
    expect(storage.data.get(LIBRARY_BACKUP_KEY)).toBe(raw);
  });

  it('if the set-aside copy cannot be written, saving is refused and the original bytes stay untouched', () => {
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, corruptRaw);
    storage.failSet = () => true; // nothing can be written at all
    const lib = new LyricsLibrary(storage);
    expect(lib.recoveredFromCorruption).toBe(true);
    expect(lib.writeProtected).toBe(true);
    const res = lib.put(entry('a'));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/paused/i);
    expect(lib.remove('a').ok).toBe(false);
    expect(lib.associate('a', 'k').ok).toBe(false);
    expect(storage.data.get(LIBRARY_KEY)).toBe(corruptRaw);
  });

  it('frees the redundant undo snapshot to make room for the set-aside copy', () => {
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, corruptRaw);
    storage.data.set(LIBRARY_PREV_KEY, '[]');
    storage.failSet = (k) => k === LIBRARY_BACKUP_KEY && storage.data.has(LIBRARY_PREV_KEY);
    const lib = new LyricsLibrary(storage);
    expect(lib.writeProtected).toBe(false);
    expect(storage.data.get(LIBRARY_BACKUP_KEY)).toBe(corruptRaw);
    expect(storage.data.has(LIBRARY_PREV_KEY)).toBe(false);
  });

  it('keeps every entry\'s original data when more than the limit is stored (nothing silently dropped at load)', () => {
    const many = Array.from({ length: MAX_ENTRIES + 5 }, (_v, i) => entry(`e${i}`, { text: 'x' }));
    const raw = JSON.stringify(many);
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, raw);
    const lib = new LyricsLibrary(storage);
    expect(lib.list()).toHaveLength(MAX_ENTRIES);
    expect(lib.recoveredFromCorruption).toBe(true);
    expect(storage.data.get(LIBRARY_BACKUP_KEY)).toBe(raw);
  });

  it('an upgrade keeps older-shaped entries intact, including fields this version does not know about', () => {
    const old = { id: 'old', kind: 'lrc', text: '[00:01.00]hello', meta: { title: 'Old', future: 'kept' }, trackKeys: ['k'], addedAt: 5, paceWpm: 80, legacyField: { n: 1 } };
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, JSON.stringify([old]));
    const lib = new LyricsLibrary(storage);
    expect(lib.recoveredFromCorruption).toBe(false);
    expect(lib.put(entry('fresh')).ok).toBe(true);
    const stored = JSON.parse(storage.data.get(LIBRARY_KEY) as string) as Record<string, unknown>[];
    expect(stored[0]).toEqual(old);
    expect(storage.data.has(LIBRARY_BACKUP_KEY)).toBe(false);
  });

  it('partly unreadable data keeps the readable entries and the complete original', () => {
    const raw = JSON.stringify([entry('good'), { id: 'bad', kind: 'pdf' }, 7]);
    const storage = new FaultyStorage();
    storage.data.set(LIBRARY_KEY, raw);
    const lib = new LyricsLibrary(storage);
    expect(lib.list().map((e) => e.id)).toEqual(['good']);
    expect(storage.data.get(LIBRARY_BACKUP_KEY)).toBe(raw);
  });
});

describe('library 2.0.2: backup, restore, duplicates and undo end to end (real files)', () => {
  const withDir = <T>(fn: (dir: string) => Promise<T>): Promise<T> => {
    const dir = mkdtempSync(path.join(tmpdir(), 'nocturne-'));
    return fn(dir).finally(() => rmSync(dir, { recursive: true, force: true }));
  };

  it('saves a backup atomically, validates it, and restores every entry, text and track association into an empty library', () =>
    withDir(async (dir) => {
      const { lib } = seeded(['a', 'b']);
      lib.associate('a', 'song-key');
      const file = path.join(dir, 'backup.json');
      await writeFileAtomic(file, lib.exportJson());
      const checked = validateBackupBytes(new Uint8Array(readFileSync(file)));
      expect(checked.ok).toBe(true);
      const fresh = new LyricsLibrary(new FaultyStorage());
      const res = fresh.importJson(checked.ok ? checked.text : '');
      expect(res).toEqual({ ok: true, added: 2, skipped: 0 });
      expect(fresh.get('a')).toEqual(lib.get('a'));
      expect(fresh.get('a')?.trackKeys).toEqual(['song-key']);
      expect(fresh.get('b')?.text).toBe('lyrics for b');
    }));

  it('a truncated or tampered backup file is refused and changes nothing', () =>
    withDir(async (dir) => {
      const { lib } = seeded(['a']);
      const json = lib.exportJson();
      const file = path.join(dir, 'cut.json');
      writeFileSync(file, json.slice(0, json.length - 12));
      expect(validateBackupBytes(new Uint8Array(readFileSync(file))).ok).toBe(false);
      writeFileSync(file, json.replace('nocturne-lyrics-library', 'something-else'));
      expect(validateBackupBytes(new Uint8Array(readFileSync(file))).ok).toBe(false);
      expect(lib.list().map((e) => e.id)).toEqual(['a']);
    }));

  it('restoring never overwrites an entry that already exists, and counts it as skipped', () => {
    const { lib } = seeded(['a']);
    const other = new LyricsLibrary(null);
    other.put(entry('a', { text: 'DIFFERENT TEXT' }));
    other.put(entry('c'));
    expect(lib.importJson(other.exportJson())).toEqual({ ok: true, added: 1, skipped: 1 });
    expect(lib.get('a')?.text).toBe('lyrics for a');
  });

  it('duplicate resolution merges track keys, and one undo restores both entries and the original keys', () => {
    const { lib } = seeded(['keep', 'dup']);
    lib.associate('keep', 'k1');
    lib.associate('dup', 'k2');
    const res = lib.resolveDuplicates('keep', ['dup']);
    expect(res).toEqual({ ok: true, removed: 1 });
    expect(lib.get('keep')?.trackKeys.sort()).toEqual(['k1', 'k2']);
    expect(lib.undoLastChange().ok).toBe(true);
    expect(lib.list().map((e) => e.id).sort()).toEqual(['dup', 'keep']);
    expect(lib.get('keep')?.trackKeys).toEqual(['k1']);
    expect(lib.get('dup')?.trackKeys).toEqual(['k2']);
  });

  it('metadata editing keeps lyrics text, kind and associations, and survives a reload', () => {
    const { storage, lib } = seeded(['a']);
    lib.associate('a', 'k');
    expect(lib.updateMeta('a', { title: '  New   Title ', artist: 'Someone', durationMs: 180_000 }).ok).toBe(true);
    const reloaded = new LyricsLibrary(storage).get('a');
    expect(reloaded?.meta).toMatchObject({ title: 'New Title', artist: 'Someone', durationMs: 180_000 });
    expect(reloaded?.text).toBe('lyrics for a');
    expect(reloaded?.trackKeys).toEqual(['k']);
  });
});

describe('atomic file export 2.0.2', () => {
  const dirOf = (): string => mkdtempSync(path.join(tmpdir(), 'nocturne-atomic-'));

  it('writes the full content and leaves no temporary file behind', async () => {
    const dir = dirOf();
    try {
      const target = path.join(dir, 'out.txt');
      await writeFileAtomic(target, 'hello ✓ தமிழ்');
      expect(readFileSync(target, 'utf8')).toBe('hello ✓ தமிழ்');
      expect(readdirSync(dir)).toEqual(['out.txt']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('replaces an existing file completely', async () => {
    const dir = dirOf();
    try {
      const target = path.join(dir, 'out.txt');
      writeFileSync(target, 'OLD CONTENT THAT IS MUCH LONGER THAN THE NEW ONE');
      await writeFileAtomic(target, 'new');
      expect(readFileSync(target, 'utf8')).toBe('new');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  /** A scripted file system: records calls and fails at a chosen step. */
  const scripted = (failAt: 'open' | 'write' | 'sync' | 'close' | 'rename' | null) => {
    const calls: string[] = [];
    const handle: AtomicFileHandle = {
      writeFile: async () => {
        calls.push('write');
        if (failAt === 'write') throw new Error('disk full');
      },
      sync: async () => {
        calls.push('sync');
        if (failAt === 'sync') throw new Error('sync failed');
      },
      close: async () => {
        calls.push('close');
        if (failAt === 'close') throw new Error('close failed');
      },
    };
    const fs: AtomicFs = {
      open: async () => {
        calls.push('open');
        if (failAt === 'open') throw new Error('cannot open');
        return handle;
      },
      rename: async () => {
        calls.push('rename');
        if (failAt === 'rename') throw new Error('locked');
      },
      unlink: async () => {
        calls.push('unlink');
      },
    };
    return { fs, calls };
  };

  it('flushes to disk before renaming over the target', async () => {
    const { fs, calls } = scripted(null);
    await writeFileAtomic('/x/target.json', 'data', fs);
    expect(calls).toEqual(['open', 'write', 'sync', 'close', 'rename']);
  });

  it.each(['open', 'write', 'sync', 'close', 'rename'] as const)('a failure at "%s" rejects, never renames a partial file over the target, and cleans up', async (step) => {
    const { fs, calls } = scripted(step);
    await expect(writeFileAtomic('/x/target.json', 'data', fs)).rejects.toThrow();
    if (step !== 'rename') expect(calls).not.toContain('rename');
    expect(calls).toContain('unlink');
  });

  it('a real failure leaves the existing target byte-for-byte unchanged', async () => {
    const dir = dirOf();
    try {
      const target = path.join(dir, 'keep.json');
      writeFileSync(target, 'PREVIOUS GOOD BACKUP');
      const failing: AtomicFs = {
        open: async (p, flags) => {
          const { promises } = await import('node:fs');
          const h = await promises.open(p, flags);
          return {
            writeFile: async () => {
              await h.writeFile('PART'); // a partial write reaches the temp file only
              throw new Error('disk full');
            },
            sync: () => h.sync(),
            close: () => h.close(),
          };
        },
        rename: async () => undefined,
        unlink: async (p) => (await import('node:fs')).promises.unlink(p),
      };
      await expect(writeFileAtomic(target, 'NEW DATA', failing)).rejects.toThrow('disk full');
      expect(readFileSync(target, 'utf8')).toBe('PREVIOUS GOOD BACKUP');
      expect(readdirSync(dir)).toEqual(['keep.json']);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('temporary names are unique even within the same millisecond', () => {
    const names = new Set(Array.from({ length: 50 }, () => tempPathFor('/a/b.json', 1000, 7)));
    expect(names.size).toBe(50);
  });
});

describe('diagnostics export validation 2.0.2', () => {
  const header = 'NOCTURNE diagnostics (redacted) - v2.0.2 - 2026-11-28T10:00:00.000Z\n[media]\n';
  const ok = (extra: string): string | null => parseDiagnosticsSaveRequest([header + extra]);

  it('a real report produced by the app passes validation unchanged', () => {
    const input: DiagnosticsInput = {
      state: { source: 'demo', media: EMPTY_SNAPSHOT, lyrics: { phase: 'idle', discovery: 'IDLE', candidates: [] } },
      clock: null, lastSmtcUpdateAt: null, now: 1000, providers: [{ id: 'p', displayName: 'Provider', configured: false, state: 'not-configured', authorization: 'licensed' }], render: null, appVersion: '2.0.2',
    };
    const text = reportToText(buildDiagnostics(input));
    expect(parseDiagnosticsSaveRequest([text])).toBe(text);
  });

  it.each([
    ['a backslash drive path', 'file: C:\\Users\\me\\song.lrc'],
    ['a forward-slash drive path', 'file: D:/Music/song.lrc'],
    ['a lower-case drive path', 'file: c:\\x'],
    ['a UNC share', 'path: \\\\server\\share\\x.lrc'],
    ['a file URL', 'url: file:///C:/x'],
    ['a macOS profile folder', 'dir: /Users/alice/Music'],
    ['a Linux home folder', 'dir: /home/alice/music'],
    ['an environment reference', 'dir: %APPDATA%'],
    ['a NUL character', 'x\u0000y'],
    ['an escape character', 'x\u001by'],
  ])('refuses %s', (_name, extra) => {
    expect(ok(extra)).toBeNull();
  });

  it('does not mistake ordinary report text for a path', () => {
    expect(containsPathLikeText('a 12:30/45 ratio, http://x is not a drive, 50% of 60%')).toBe(false);
    expect(ok('lastMetadataUpdate: 3 s ago\nframeRate: 60 fps\n')).not.toBeNull();
    expect(hasForbiddenControlChars('line one\nline two\ttabbed\r\n')).toBe(false);
  });
});

describe('playback clock 2.0.2 edge cases', () => {
  const S = (at: number, positionMs: number | null, over: { playing?: boolean; durationMs?: number | null; trackKey?: string | null } = {}) => ({
    at,
    positionMs,
    playing: over.playing ?? true,
    durationMs: over.durationMs === undefined ? 200_000 : over.durationMs,
    trackKey: over.trackKey === undefined ? 't' : over.trackKey,
  });

  it('accepts a position up to the duration plus the slack (clamped), and rejects one beyond it', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 1000));
    expect(c.observe(S(1000, 200_000 + DURATION_SLACK_MS)).kind).not.toBe('rejected');
    expect(c.read(1000).positionMs).toBeLessThanOrEqual(200_000);
    const c2 = new PlaybackClock();
    c2.observe(S(0, 1000));
    expect(c2.observe(S(1000, 200_000 + DURATION_SLACK_MS + 1)).kind).toBe('rejected');
  });

  it('never runs past the track duration while free-running', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 199_000));
    expect(c.read(15_000).positionMs).toBe(200_000); // inside the silence window, so the clock still claims a position
  });

  it('a pause holds the position for any length of time, and resume continues from there (the paused time is not counted)', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 10_000));
    c.observe(S(5000, 15_000, { playing: false }));
    expect(c.read(600_000).positionMs).toBe(15_000);
    expect(c.read(600_000).quality).toBe('tracking');
    c.observe(S(600_000, 15_000, { playing: true }));
    expect(c.read(601_000).positionMs).toBe(16_000);
  });

  it('a seek while paused is applied immediately and stays held', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 10_000, { playing: false }));
    expect(c.observe(S(2000, 120_000, { playing: false })).kind).toBe('seek');
    expect(c.read(9000).positionMs).toBe(120_000);
  });

  it('readings never decrease while playing through report jitter inside the dead band', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 0));
    let last = -1;
    for (let t = 0; t <= 20_000; t += 250) {
      if (t % 1000 === 0) c.observe(S(t, t + (t % 2000 === 0 ? 80 : -80)));
      const p = c.read(t).positionMs as number;
      expect(p).toBeGreaterThanOrEqual(last);
      last = p;
    }
  });

  it('a reading requested earlier than the anchor does not run backwards', () => {
    const c = new PlaybackClock();
    c.observe(S(10_000, 5000));
    expect(c.read(9000).positionMs).toBe(5000);
  });

  it('a duration that arrives late starts clamping from then on', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 85_000, { durationMs: null }));
    expect(c.read(15_000).positionMs).toBe(100_000); // no duration known yet: no upper clamp
    c.observe(S(15_000, 100_000, { durationMs: 90_000 }));
    expect(c.read(16_000).positionMs).toBeLessThanOrEqual(90_000);
  });

  it('goes unavailable after the player is silent too long while playing, and recovers on the next valid report', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 1000));
    expect(c.read(LOST_MS + 1).quality).toBe('unavailable');
    expect(c.read(LOST_MS + 1).positionMs).toBeNull();
    c.observe(S(LOST_MS + 2, 50_000));
    expect(c.read(LOST_MS + 2).quality).toBe('tracking');
  });

  it('report with NaN, Infinity, negative or missing position is rejected and the estimate keeps going', () => {
    const c = new PlaybackClock();
    c.observe(S(0, 1000));
    for (const bad of [Number.NaN, Number.POSITIVE_INFINITY, -5, null]) expect(c.observe(S(500, bad)).kind).toBe('rejected');
    expect(c.read(1000).positionMs).toBe(2000);
  });
});

describe('timeline edge cases 2.0.2', () => {
  const sane = (words: { time: number; text: string }[]): void => {
    let last = -Infinity;
    for (const w of words) {
      expect(Number.isFinite(w.time)).toBe(true);
      expect(w.time).toBeGreaterThanOrEqual(0);
      expect(w.time).toBeGreaterThanOrEqual(last);
      expect(w.text.length).toBeGreaterThan(0);
      last = w.time;
    }
  };

  it('empty, whitespace-only and tag-only input is rejected with a message, never an empty "success"', () => {
    for (const text of ['', '   \n\t', '[ar:Someone]\n[ti:Title]']) {
      const r = buildFromLrc(text);
      expect(r.ok).toBe(false);
      expect(r.words).toEqual([]);
      expect(r.errors.length).toBeGreaterThan(0);
    }
    expect(buildFromPlainText('   \n  ').ok).toBe(false);
  });

  it('out-of-order lines, duplicate timestamps and a negative offset still give ordered, finite, non-negative word times', () => {
    const lrc = '[offset:-5000]\n[00:20.00]third line here\n[00:02.00]first one\n[00:02.00]same instant\n[00:10.00]second';
    const r = buildFromLrc(lrc);
    expect(r.ok).toBe(true);
    sane(r.words);
    expect(r.words.map((w) => w.text)).toContain('first');
  });

  it('very large timestamps and long lines stay finite and bounded', () => {
    const r = buildFromLrc(`[99:59.99]${'word '.repeat(2000)}\n[00:01.00]start`);
    expect(r.ok).toBe(true);
    sane(r.words);
    expect(parseLrc('[00:01.00]' + 'x'.repeat(5000)).lines.every((l) => l.text.length <= 500)).toBe(true);
  });

  it('enhanced word tags that go backwards are still emitted in non-decreasing time order', () => {
    const r = buildFromLrc('[00:10.00]<00:12.00>late <00:10.50>early <00:11.00>middle');
    expect(r.ok).toBe(true);
    sane(r.words);
  });

  it('plain text with a single word and with unicode produces a usable, finite timeline', () => {
    for (const text of ['hello', 'வணக்கம் உலகம்\nこんにちは世界', '🌙']) {
      const r = buildFromPlainText(text);
      expect(r.ok).toBe(true);
      sane(r.words);
    }
  });
});
