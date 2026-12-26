import { describe, expect, it } from 'vitest';
import { describeEntry, duplicateGroups, overviewOf, queryLibrary } from '../services/lyrics/libraryView';
import type { LibraryEntry } from '../services/lyrics/lyricsLibrary';

const LRC = '[00:01.00]hello little star\n[00:04.00]shine so bright';
const ELRC = '[00:01.00]<00:01.00>hello <00:01.50>little <00:02.00>star';
const e = (id: string, kind: 'lrc' | 'txt', text: string, title: string, artist: string, addedAt: number, album?: string): LibraryEntry => ({
  id, kind, text, meta: { title, artist, album }, trackKeys: [], addedAt,
});
const set = [
  e('1', 'lrc', LRC, 'Blue Moon', 'Sinatra', 10, 'Classics'),
  e('2', 'txt', 'plain words here', 'Red Sun', 'Other', 30),
  e('3', 'lrc', ELRC, 'Gold Sea', 'Sinatra', 20),
  e('4', 'lrc', '', 'Broken', 'Nobody', 5),
];

describe('library view 2.0: timing quality', () => {
  it('labels enhanced LRC word-exact', () => expect(describeEntry(set[2]).timing).toBe('word-exact'));
  it('labels standard LRC as estimated', () => expect(describeEntry(set[0]).timing).toBe('line-estimated'));
  it('labels TXT unsynchronised', () => expect(describeEntry(set[1]).timing).toBe('unsynchronized'));
  it('flags an unparsable entry invalid instead of throwing', () => {
    const v = describeEntry(set[3]);
    expect(v.timing).toBe('invalid');
    expect(v.wordCount).toBe(0);
  });
});

describe('library view 2.0: query', () => {
  it('sorts newest first', () => expect(queryLibrary(set, {}).map((v) => v.entry.id)).toEqual(['2', '3', '1', '4']));
  it('searches title, artist, album', () => {
    expect(queryLibrary(set, { text: 'sinatra' }).map((v) => v.entry.id)).toEqual(['3', '1']);
    expect(queryLibrary(set, { text: 'classics' }).map((v) => v.entry.id)).toEqual(['1']);
  });
  it('filters by format and timing and combines with search', () => {
    expect(queryLibrary(set, { format: 'txt' }).map((v) => v.entry.id)).toEqual(['2']);
    expect(queryLibrary(set, { timing: 'word-exact' }).map((v) => v.entry.id)).toEqual(['3']);
    expect(queryLibrary(set, { timing: 'invalid' }).map((v) => v.entry.id)).toEqual(['4']);
    expect(queryLibrary(set, { format: 'lrc', text: 'sinatra', timing: 'line-estimated' }).map((v) => v.entry.id)).toEqual(['1']);
  });
});

describe('library view 2.0: overview and duplicates', () => {
  it('counts tracks, entries, invalid and recent', () => {
    const o = overviewOf(set);
    expect(o.totalEntries).toBe(4);
    expect(o.totalTracks).toBe(4);
    expect(o.invalidEntries).toBe(1);
    expect(o.recent.map((x) => x.id)).toEqual(['2', '3', '1']);
  });
  it('groups identical lyrics', () => {
    const dup = [...set, e('5', 'txt', 'plain words here\r\n', 'Red Sun (copy)', 'Other', 40)];
    expect(duplicateGroups(dup).map((g) => g.map((x) => x.id))).toEqual([['2', '5']]);
    expect(duplicateGroups(set)).toEqual([]);
  });
});
