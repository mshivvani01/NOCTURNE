import { describe, expect, it } from 'vitest';
import { EXPORT_FORMAT, LIBRARY_BACKUP_KEY, LIBRARY_KEY, LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage, LibraryEntry } from '../services/lyrics/lyricsLibrary';

const mem = (init: Record<string, string> = {}): KeyValueStorage & { data: Map<string, string> } => {
  const data = new Map(Object.entries(init));
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
};
const entry = (id: string, title: string, text = 'la la la', artist = 'Artist'): LibraryEntry => ({
  id, kind: 'txt', text, meta: { title, artist }, trackKeys: [], addedAt: 1,
});

describe('library 1.9.2: corrupt data is preserved, not overwritten', () => {
  it('sets aside unparsable storage and starts empty', () => {
    const s = mem({ [LIBRARY_KEY]: '{not json' });
    const lib = new LyricsLibrary(s);
    expect(lib.list()).toEqual([]);
    expect(lib.recoveredFromCorruption).toBe(true);
    expect(s.data.get(LIBRARY_BACKUP_KEY)).toBe('{not json');
  });
  it('keeps valid entries and backs up the original when only some are unreadable', () => {
    const raw = JSON.stringify([entry('a', 'A'), { id: 5 }]);
    const s = mem({ [LIBRARY_KEY]: raw });
    const lib = new LyricsLibrary(s);
    expect(lib.list().map((e) => e.id)).toEqual(['a']);
    expect(s.data.get(LIBRARY_BACKUP_KEY)).toBe(raw);
  });
  it('does not flag healthy or empty storage', () => {
    expect(new LyricsLibrary(mem()).recoveredFromCorruption).toBe(false);
    expect(new LyricsLibrary(mem({ [LIBRARY_KEY]: JSON.stringify([entry('a', 'A')]) })).recoveredFromCorruption).toBe(false);
  });
  it('works without storage', () => {
    expect(new LyricsLibrary(null).list()).toEqual([]);
  });
});

describe('library 1.9.2: search and duplicates', () => {
  const lib = new LyricsLibrary(mem());
  lib.put(entry('a', 'Blue Moon', 'one', 'Sinatra'));
  lib.put(entry('b', 'Red Sun', 'two', 'Other'));
  it('searches title and artist case-insensitively', () => {
    expect(lib.search('blue').map((e) => e.id)).toEqual(['a']);
    expect(lib.search('OTHER').map((e) => e.id)).toEqual(['b']);
    expect(lib.search('zzz')).toEqual([]);
  });
  it('empty query returns everything', () => {
    expect(lib.search('  ')).toHaveLength(2);
  });
  it('finds duplicates by kind and normalised text', () => {
    expect(lib.findDuplicate('txt', 'one\r\n')?.id).toBe('a');
    expect(lib.findDuplicate('lrc', 'one')).toBeUndefined();
    expect(lib.findDuplicate('txt', 'different')).toBeUndefined();
  });
});

describe('library 1.9.2: export and import', () => {
  it('round-trips entries and track associations', () => {
    const a = new LyricsLibrary(mem());
    a.put(entry('a', 'A'));
    a.associate('a', 'key-1');
    const b = new LyricsLibrary(mem());
    const r = b.importJson(a.exportJson(123));
    expect(r).toEqual({ ok: true, added: 1, skipped: 0 });
    expect(b.get('a')?.trackKeys).toEqual(['key-1']);
  });
  it('never overwrites an existing id and counts it as skipped', () => {
    const a = new LyricsLibrary(mem());
    a.put(entry('a', 'Mine', 'original'));
    const other = new LyricsLibrary(mem());
    other.put(entry('a', 'Theirs', 'replacement'));
    other.put(entry('b', 'New'));
    expect(a.importJson(other.exportJson())).toEqual({ ok: true, added: 1, skipped: 1 });
    expect(a.get('a')?.text).toBe('original');
  });
  it('skips invalid entries inside an otherwise valid file', () => {
    const json = JSON.stringify({ format: EXPORT_FORMAT, version: 1, entries: [entry('a', 'A'), { nope: true }] });
    expect(new LyricsLibrary(mem()).importJson(json)).toEqual({ ok: true, added: 1, skipped: 1 });
  });
  it('rejects non-library input without changing anything', () => {
    const lib = new LyricsLibrary(mem());
    for (const bad of ['', 'nope', '[]', '{"format":"other","entries":[]}', '{"format":"' + EXPORT_FORMAT + '"}']) {
      expect(lib.importJson(bad).ok).toBe(false);
    }
    expect(lib.list()).toEqual([]);
  });
});
