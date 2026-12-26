import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { buildFromLrc, buildFromPlainText } from '../services/timeline/lyricsToTimeline';
import type { TimelineEvent } from '../types/lyrics';

/**
 * Phase 4 (1.9.1): the timeline is driven from REAL lyric files on disk (test-fixtures/lyrics), the way the
 * application imports them. The player position is simulated by the test; no Windows / Spotify is involved.
 */
const read = (name: string): string => fs.readFileSync(path.join('test-fixtures', 'lyrics', name), 'utf8');

const engineFor = (text: string, kind: 'lrc' | 'txt') => {
  const b = kind === 'lrc' ? buildFromLrc(text) : buildFromPlainText(text);
  const e = new LyricsTimelineEngine();
  const events: TimelineEvent[] = [];
  e.subscribe((ev) => events.push(ev));
  e.load({ id: 'fixture', title: 'fixture', words: b.words, groups: b.groups });
  return { b, e, events };
};
const revealedTexts = (b: { words: { text: string }[] }, n: number): string[] => b.words.slice(0, n).map((w) => w.text);

describe('real lyric files: Enhanced LRC (exact word times)', () => {
  const { b } = engineFor(read('enhanced.lrc'), 'lrc');
  it('is labelled word-exact and keeps the file times verbatim', () => {
    expect(b.timingMode).toBe('word-exact');
    expect(b.words.map((w) => w.time)).toEqual([10, 10.5, 11, 11.6, 13, 13.4, 14, 20, 20.5, 21]);
  });
  it('active word follows the position: nothing before 10 s, then exactly the words whose time has passed', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(9.9, true); // first report: the idle timeline seeks to it
    expect(f.e.getSnapshot().revealed).toBe(0);
    f.e.update(100); // frame loop advances the clock to 10.0 s
    expect(revealedTexts(f.b, f.e.getSnapshot().revealed)).toEqual(['silver']);
    f.e.syncTo(11.05, true); // > tolerance away: re-seek
    expect(revealedTexts(f.b, f.e.getSnapshot().revealed)).toEqual(['silver', 'lights', 'fall']);
  });
  it('playing from the clock reveals words in order, one event each, without repeats', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(9.5, true);
    for (let i = 0; i < 60; i++) f.e.update(100); // 9.5 -> 15.5 s
    const idx = f.events.filter((x) => x.type === 'reveal').map((x) => (x as { index: number }).index);
    expect(idx).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it('pause holds the position; resume continues from the same word', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(11.1, true);
    const before = f.e.getSnapshot().revealed;
    f.e.syncTo(11.1, false);
    for (let i = 0; i < 50; i++) f.e.update(100); // paused: no advance
    expect(f.e.getSnapshot().revealed).toBe(before);
    expect(f.e.getTime()).toBeCloseTo(11.1, 5);
    f.e.syncTo(11.1, true);
    f.e.update(600);
    expect(f.e.getSnapshot().revealed).toBe(before + 1); // 'slow' at 11.6
  });
  it('seeking forward and backward re-aligns immediately', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(20.6, true);
    expect(f.e.getSnapshot().revealed).toBe(9);
    f.e.syncTo(10.2, true);
    expect(f.e.getSnapshot().revealed).toBe(1);
    expect(f.events.some((x) => x.type === 'seek')).toBe(true);
  });
  it('no flicker at a word boundary: report jitter within the tolerance never re-seeks or un-reveals a word', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(10.45, true);
    const seeks = () => f.events.filter((x) => x.type === 'seek').length;
    const base = seeks();
    let last = f.e.getSnapshot().revealed;
    for (const jitter of [0.1, -0.1, 0.2, -0.05, 0.12, -0.2, 0.15]) {
      f.e.update(100);
      f.e.syncTo(f.e.getTime() + jitter, true, 0.35); // the same tolerance MusicSession uses
      const now = f.e.getSnapshot().revealed;
      expect(now).toBeGreaterThanOrEqual(last);
      last = now;
    }
    expect(seeks()).toBe(base);
  });
  it('end of the song completes and never reveals more than exists', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(500, true);
    expect(f.e.getSnapshot()).toMatchObject({ revealed: 10, total: 10, state: 'complete' });
  });
});

describe('real lyric files: standard LRC (estimated word times)', () => {
  const { b, e } = engineFor(read('standard.lrc'), 'lrc');
  it('is labelled line-estimated, never word-exact; line starts are exact', () => {
    expect(b.timingMode).toBe('line-estimated');
    expect(b.words[0].time).toBe(10);
    const over = b.words.findIndex((w) => w.text === 'over');
    expect(b.words[over].time).toBe(14);
    expect(b.words.findIndex((w) => w.text === 'hold')).toBeGreaterThan(over);
  });
  it('interpolated words fall inside their own line interval and are strictly ordered', () => {
    const t = b.words.map((w) => w.time);
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
    expect(t[3]).toBeLessThan(14); // 'slow' belongs to the 10-14 s line
  });
  it('line start reveals the first word of that line, not the next line', () => {
    e.syncTo(14.0, true);
    expect(revealedTexts(b, e.getSnapshot().revealed)).toContain('over');
    expect(revealedTexts(b, e.getSnapshot().revealed)).not.toContain('quiet');
  });
});

describe('real lyric files: TXT (no timestamps => progressive reading mode)', () => {
  const { b, e } = engineFor(read('plain.txt'), 'txt');
  it('is labelled unsynchronized and does not pretend to know the song position', () => {
    expect(b.timingMode).toBe('unsynchronized');
    expect(b.words.map((w) => w.text)).toEqual(['silver', 'lights', 'fall', 'slow', 'over', 'quiet', 'water', 'hold', 'the', 'night']);
  });
  it('follows play/pause only (freeRun) and holds while paused', () => {
    e.freeRun(true);
    for (let i = 0; i < 10; i++) e.update(100);
    const n = e.getSnapshot().revealed;
    e.freeRun(false);
    for (let i = 0; i < 100; i++) e.update(100);
    expect(e.getSnapshot().revealed).toBe(n);
    expect(e.getSnapshot().state).toBe('paused');
    e.freeRun(true);
    expect(e.getSnapshot().state).toBe('playing');
  });
});

describe('real lyric files: track change', () => {
  it('clearing / loading the next song leaves nothing of the previous lyrics behind', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(12, true);
    expect(f.e.getSnapshot().revealed).toBeGreaterThan(0);
    f.e.clear();
    expect(f.e.getSnapshot()).toMatchObject({ total: 0, revealed: 0, state: 'idle' });
    expect(f.e.hasWords()).toBe(false);
    const other = buildFromLrc(read('other-song.lrc'));
    f.e.load({ id: 'other', title: 'other', words: other.words, groups: other.groups });
    const loads = f.events.filter((x) => x.type === 'load');
    const last = loads[loads.length - 1] as { words: { text: string }[] };
    expect(last.words.map((w) => w.text)).toEqual(['completely', 'different', 'words', 'nothing', 'shared']);
    expect(f.e.getSnapshot()).toMatchObject({ revealed: 0, sequenceId: 'other' });
    f.e.syncTo(6, true);
    const revealedNow = f.events.filter((x) => x.type === 'reveal' || x.type === 'seek');
    expect(JSON.stringify(revealedNow.slice(-2))).not.toMatch(/silver|lights/);
  });
  it('position from the previous song is not reused: the new song starts from its own position', () => {
    const f = engineFor(read('enhanced.lrc'), 'lrc');
    f.e.syncTo(20.6, true);
    f.e.clear();
    const o = buildFromLrc(read('other-song.lrc'));
    f.e.load({ id: 'o', title: 'o', words: o.words, groups: o.groups });
    expect(f.e.getTime()).toBe(0);
  });
});
