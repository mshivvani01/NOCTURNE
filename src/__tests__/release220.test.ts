import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  LIBRARY_BACKUP_KEY, LIBRARY_BACKUP_SLOTS, LIBRARY_BACKUP_STAGING_KEY, LIBRARY_KEY, LIBRARY_PREV_KEY, LyricsLibrary, isValidSnapshot, libraryBackupKey,
} from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage, LibraryEntry } from '../services/lyrics/lyricsLibrary';

class Mem implements KeyValueStorage {
  data = new Map<string, string>();
  failSet: ((k: string, v: string) => boolean) | null = null;
  getItem(k: string): string | null { return this.data.get(k) ?? null; }
  setItem(k: string, v: string): void {
    if (this.failSet?.(k, v)) throw new Error('QuotaExceededError');
    this.data.set(k, v);
  }
  removeItem(k: string): void { this.data.delete(k); }
}
const entry = (id: string, over: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id, kind: 'txt', text: `lyrics for ${id}`, meta: { title: `Song ${id}`, artist: 'Artist' }, trackKeys: [], addedAt: 1000, ...over,
});
const stored = (...ids: string[]): string => JSON.stringify(ids.map((i) => entry(i)));

describe('2.2.0 Defect A: backup rotation never loses a valid backup', () => {
  it('keeps five copies', () => expect(LIBRARY_BACKUP_SLOTS).toBe(5));
  it('four, five corruption events keep every copy; the sixth drops only the oldest', () => {
    const s = new Mem();
    for (let i = 1; i <= 5; i++) { s.data.set(LIBRARY_KEY, `{bad ${i}`); new LyricsLibrary(s); }
    expect(new LyricsLibrary(s).listBackups()).toEqual(['{bad 5', '{bad 4', '{bad 3', '{bad 2', '{bad 1']);
    s.data.set(LIBRARY_KEY, '{bad 6'); new LyricsLibrary(s);
    expect(new LyricsLibrary(s).listBackups()).toEqual(['{bad 6', '{bad 5', '{bad 4', '{bad 3', '{bad 2']);
  });
  it('a full history is untouched when the new copy cannot be written at all', () => {
    const s = new Mem();
    for (let i = 1; i <= 5; i++) { s.data.set(LIBRARY_KEY, `{bad ${i}`); new LyricsLibrary(s); }
    const before = [...Array(5).keys()].map((i) => s.data.get(libraryBackupKey(i)));
    s.failSet = () => true;
    s.data.set(LIBRARY_KEY, '{bad 6');
    const lib = new LyricsLibrary(s);
    expect(lib.writeProtected).toBe(true);
    expect([...Array(5).keys()].map((i) => s.data.get(libraryBackupKey(i)))).toEqual(before);
    expect(s.data.get(LIBRARY_KEY)).toBe('{bad 6');
  });
  it('the oldest copy survives if staging the new copy fails (nothing shifted before the new one is safe)', () => {
    const s = new Mem();
    for (let i = 1; i <= 5; i++) { s.data.set(LIBRARY_KEY, `{bad ${i}`); new LyricsLibrary(s); }
    s.failSet = (k) => k === LIBRARY_BACKUP_STAGING_KEY;
    s.data.set(LIBRARY_KEY, '{bad 6');
    new LyricsLibrary(s);
    expect(s.data.get(libraryBackupKey(4))).toBe('{bad 1');
  });
  it('a copy stranded in staging by an interrupted rotation is still listed and is promoted next time', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, '{a'); new LyricsLibrary(s);
    s.failSet = (k) => k === LIBRARY_BACKUP_KEY; // slot 0 write fails after staging succeeded
    s.data.set(LIBRARY_KEY, '{b');
    new LyricsLibrary(s);
    expect(s.data.get(LIBRARY_BACKUP_STAGING_KEY)).toBe('{b');
    expect(new LyricsLibrary(s).listBackups()).toContain('{b');
    s.failSet = null;
    s.data.set(LIBRARY_KEY, '{c');
    new LyricsLibrary(s);
    expect(new LyricsLibrary(s).listBackups()).toEqual(expect.arrayContaining(['{a', '{b', '{c']));
    expect(s.data.has(LIBRARY_BACKUP_STAGING_KEY)).toBe(false);
  });
});

describe('2.2.0 Defect B: undo snapshot integrity', () => {
  it('isValidSnapshot accepts only arrays of entirely valid entries', () => {
    expect(isValidSnapshot(stored('a', 'b'))).toBe(true);
    expect(isValidSnapshot('[]')).toBe(true);
    expect(isValidSnapshot('{"x":1}')).toBe(false);
    expect(isValidSnapshot(stored('a').slice(0, -5))).toBe(false);
    expect(isValidSnapshot(JSON.stringify([entry('a'), { id: 'bad' }]))).toBe(false);
    expect(isValidSnapshot(null)).toBe(false);
  });
  it('unreadable library text loaded at start never becomes an undo snapshot', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, stored('a', 'b').slice(0, -10));
    const lib = new LyricsLibrary(s);
    expect(lib.put(entry('n')).ok).toBe(true);
    expect(s.data.has(LIBRARY_PREV_KEY)).toBe(false);
    expect(lib.canUndo()).toBe(false);
  });
  it('a library with some invalid entries is not stored as a snapshot either', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, JSON.stringify([entry('a'), { id: 'broken' }]));
    const lib = new LyricsLibrary(s);
    lib.put(entry('n'));
    expect(s.data.has(LIBRARY_PREV_KEY)).toBe(false);
  });
  it('a stale snapshot is removed rather than left for Undo to apply after an unreadable state', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, stored('a'));
    const lib = new LyricsLibrary(s);
    lib.put(entry('b'));
    expect(lib.canUndo()).toBe(true);
    // storage is damaged behind our back, then the app restarts and saves again
    s.data.set(LIBRARY_KEY, '{broken');
    const lib2 = new LyricsLibrary(s);
    lib2.put(entry('c'));
    expect(s.data.has(LIBRARY_PREV_KEY)).toBe(false);
  });
  it('undo refuses a snapshot containing any unreadable entry and keeps the current library', () => {
    const s = new Mem();
    const lib = new LyricsLibrary(s);
    lib.put(entry('a'));
    lib.put(entry('b'));
    s.data.set(LIBRARY_PREV_KEY, JSON.stringify([entry('a'), { id: 'junk' }]));
    expect(lib.canUndo()).toBe(false);
    const r = lib.undoLastChange();
    expect(r.ok).toBe(false);
    expect(lib.list().map((e) => e.id)).toEqual(['a', 'b']);
    expect(s.data.get(LIBRARY_KEY)).toBe(JSON.stringify(lib.list()));
  });
  it('undo of truncated snapshot text leaves the current library untouched', () => {
    const s = new Mem();
    const lib = new LyricsLibrary(s);
    lib.put(entry('a'));
    s.data.set(LIBRARY_PREV_KEY, stored('a', 'b').slice(0, 30));
    expect(lib.undoLastChange().ok).toBe(false);
    expect(lib.list()).toHaveLength(1);
  });
  it('a valid undo still works and can be redone', () => {
    const s = new Mem();
    const lib = new LyricsLibrary(s);
    lib.put(entry('a'));
    lib.put(entry('b'));
    expect(lib.undoLastChange().ok).toBe(true);
    expect(lib.list().map((e) => e.id)).toEqual(['a']);
    expect(lib.undoLastChange().ok).toBe(true);
    expect(lib.list().map((e) => e.id)).toEqual(['a', 'b']);
  });
});

describe('2.2.0 Defect C: per-entry recovery selection', () => {
  const setup = (): { lib: LyricsLibrary; raw: string } => ({ lib: (() => { const l = new LyricsLibrary(new Mem()); l.put(entry('keep')); return l; })(), raw: stored('x', 'y', 'z') });
  it('adds only the selected entries, as one undo step', () => {
    const { lib, raw } = setup();
    const r = lib.mergeFrom(raw, new Set(['x', 'z']));
    expect(r).toMatchObject({ ok: true, added: 2 });
    expect(lib.list().map((e) => e.id)).toEqual(['keep', 'x', 'z']);
    expect(lib.undoLastChange().ok).toBe(true);
    expect(lib.list().map((e) => e.id)).toEqual(['keep']);
  });
  it('an empty selection changes nothing', () => {
    const { lib, raw } = setup();
    expect(lib.mergeFrom(raw, new Set())).toMatchObject({ ok: true, added: 0 });
    expect(lib.list()).toHaveLength(1);
  });
  it('ids that are not recoverable (already present or unknown) cannot be forced in', () => {
    const { lib, raw } = setup();
    const r = lib.mergeFrom(raw, new Set(['keep', 'nope', 'y']));
    expect(r).toMatchObject({ ok: true, added: 1 });
    expect(lib.list().map((e) => e.id)).toEqual(['keep', 'y']);
  });
  it('no selection argument keeps the 2.1.0 behaviour (add everything addable)', () => {
    const { lib, raw } = setup();
    expect(lib.mergeFrom(raw)).toMatchObject({ ok: true, added: 3 });
  });
});

describe('2.2.0 release hygiene and recovery UI wiring (source-level; see docs for what was rendered)', () => {
  const read = (f: string): string => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
  it('package.json and the lockfile agree on a 2.x version', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect(pkg.version).toMatch(/^[2-6]\.\d+\.\d+$/); // exact version asserted in release300.test.ts
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages['']?.version).toBe(pkg.version);
  });
  it('the recovery view offers per-entry checkboxes, select all/none, and passes the selection to mergeFrom', () => {
    const src = read('src/components/LibraryRecovery.tsx');
    expect(src).toContain('type="checkbox"');
    expect(src).toContain('Select all');
    expect(src).toContain('Select none');
    expect(src).toMatch(/mergeFrom\(raw, new Set\(/);
  });
});
