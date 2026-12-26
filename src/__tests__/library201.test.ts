import { describe, expect, it } from 'vitest';
import { LIBRARY_PREV_KEY, LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage, LibraryEntry } from '../services/lyrics/lyricsLibrary';
import { compareEntries, duplicateCandidates, sameSongGroups } from '../services/lyrics/libraryView';

const mem = (): KeyValueStorage & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
};
const e = (id: string, title: string, text: string, artist = 'Artist', kind: 'lrc' | 'txt' = 'txt', keys: string[] = []): LibraryEntry => ({
  id, kind, text, meta: { title, artist }, trackKeys: keys, addedAt: Number(id.replace(/\D/g, '')) || 1,
});

describe('metadata editing 2.0.1', () => {
  const setup = () => {
    const lib = new LyricsLibrary(mem());
    lib.put(e('a1', 'Blue Moon', 'blue words', 'Sinatra', 'lrc', ['k-blue']));
    lib.put(e('b2', 'Red Sun', 'red words'));
    return lib;
  };
  it('changes metadata and keeps lyrics, kind and associations untouched', () => {
    const lib = setup();
    expect(lib.updateMeta('a1', { title: '  Blue   Moon (Live) ', artist: 'Frank', album: 'Live', durationMs: 183000 })).toEqual({ ok: true });
    const x = lib.get('a1');
    expect(x?.meta).toEqual({ title: 'Blue Moon (Live)', artist: 'Frank', album: 'Live', durationMs: 183000 });
    expect(x?.text).toBe('blue words');
    expect(x?.kind).toBe('lrc');
    expect(x?.trackKeys).toEqual(['k-blue']);
  });
  it('rejects bad input without changing the entry', () => {
    const lib = setup();
    for (const bad of [{ title: '   ' }, { title: 'x'.repeat(201) }, { title: 'ok', artist: 'y'.repeat(201) }, { title: 'ok', durationMs: 5 }, { title: 'ok', durationMs: Number.NaN }]) {
      expect(lib.updateMeta('a1', bad).ok).toBe(false);
    }
    expect(lib.get('a1')?.meta.title).toBe('Blue Moon');
  });
  it('refuses an edit that would collide with another song, and unknown ids', () => {
    const lib = setup();
    expect(lib.updateMeta('b2', { title: 'Blue Moon', artist: 'Sinatra' }).ok).toBe(false);
    expect(lib.get('b2')?.meta.title).toBe('Red Sun');
    expect(lib.updateMeta('nope', { title: 'x' }).ok).toBe(false);
  });
  it('can clear the duration with null', () => {
    const lib = setup();
    lib.updateMeta('a1', { title: 'Blue Moon', artist: 'Sinatra', durationMs: 100000 });
    lib.updateMeta('a1', { title: 'Blue Moon', artist: 'Sinatra', durationMs: null });
    expect(lib.get('a1')?.meta.durationMs).toBeUndefined();
  });
});

describe('duplicate resolution 2.0.1', () => {
  const setup = () => {
    const lib = new LyricsLibrary(mem());
    lib.put(e('a1', 'Song', 'same words', 'X', 'txt', ['k1']));
    lib.put(e('b2', 'Song (copy)', 'same words', 'X', 'txt', ['k2']));
    lib.put(e('c3', 'Other', 'different'));
    return lib;
  };
  it('keeps one, removes the rest and merges explicit associations', () => {
    const lib = setup();
    expect(lib.resolveDuplicates('a1', ['b2'])).toEqual({ ok: true, removed: 1 });
    expect(lib.list().map((x) => x.id)).toEqual(['a1', 'c3']);
    expect(lib.get('a1')?.trackKeys.sort()).toEqual(['k1', 'k2']);
  });
  it('refuses invalid requests and changes nothing', () => {
    const lib = setup();
    expect(lib.resolveDuplicates('a1', []).ok).toBe(false);
    expect(lib.resolveDuplicates('a1', ['a1']).ok).toBe(false);
    expect(lib.resolveDuplicates('zzz', ['b2']).ok).toBe(false);
    expect(lib.resolveDuplicates('a1', ['b2', 'ghost']).ok).toBe(false);
    expect(lib.list()).toHaveLength(3);
    expect(lib.get('a1')?.trackKeys).toEqual(['k1']);
  });
  it('finds candidates by identical text and by same song, in one group each', () => {
    const lib = setup();
    lib.put(e('d4', 'Other', 'other words', 'Artist'));
    const groups = duplicateCandidates(lib.list()).map((g) => g.map((x) => x.id).sort());
    expect(groups).toEqual([['a1', 'b2'], ['c3', 'd4']]);
    expect(sameSongGroups(lib.list()).map((g) => g.length)).toEqual([2]);
  });
  it('compares entries for the chooser', () => {
    const c = compareEntries(e('a1', 'S', 'one\ntwo\nthree'), e('b2', 'S', 'one\nTWO\nthree\nfour'));
    expect(c.sameText).toBe(false);
    expect(c.lines).toEqual([3, 4]);
    expect(c.firstDifferingLine).toBe(2);
    expect(compareEntries(e('a1', 'S', 'same'), e('b2', 'S', 'same\r\n')).sameText).toBe(true);
  });
});

describe('one-step undo 2.0.1', () => {
  it('restores the library before the last change, and again redoes it', () => {
    const lib = new LyricsLibrary(mem());
    lib.put(e('a1', 'A', 'a'));
    lib.put(e('b2', 'B', 'b'));
    expect(lib.canUndo()).toBe(true);
    lib.remove('b2');
    expect(lib.list().map((x) => x.id)).toEqual(['a1']);
    expect(lib.undoLastChange()).toEqual({ ok: true });
    expect(lib.list().map((x) => x.id)).toEqual(['a1', 'b2']);
    expect(lib.undoLastChange()).toEqual({ ok: true });
    expect(lib.list().map((x) => x.id)).toEqual(['a1']);
  });
  it('survives a reload (the snapshot is persisted)', () => {
    const s = mem();
    const lib = new LyricsLibrary(s);
    lib.put(e('a1', 'A', 'a'));
    lib.put(e('b2', 'B', 'b'));
    lib.resolveDuplicates('a1', ['b2']);
    const again = new LyricsLibrary(s);
    expect(again.list()).toHaveLength(1);
    expect(again.undoLastChange().ok).toBe(true);
    expect(again.list()).toHaveLength(2);
  });
  it('never applies an unreadable snapshot', () => {
    const s = mem();
    const lib = new LyricsLibrary(s);
    lib.put(e('a1', 'A', 'a'));
    s.data.set(LIBRARY_PREV_KEY, '{broken');
    expect(lib.undoLastChange().ok).toBe(false);
    expect(lib.list()).toHaveLength(1);
  });
  it('reports nothing to undo on a fresh library', () => {
    expect(new LyricsLibrary(mem()).undoLastChange().ok).toBe(false);
    expect(new LyricsLibrary(null).canUndo()).toBe(false);
  });
  it('a failed backup import does not disturb the library', () => {
    const lib = new LyricsLibrary(mem());
    lib.put(e('a1', 'A', 'a'));
    expect(lib.importJson('{"format":"x"}').ok).toBe(false);
    expect(lib.list()).toHaveLength(1);
  });
});
