import { describe, expect, it } from 'vitest';
import { segmentLine } from '../services/timeline/wordSegmentation';
import { buildFromLrc, buildFromPlainText, computeGroups, SCENE_MAX_WORDS } from '../services/timeline/lyricsToTimeline';
import { LyricsTimelineEngine, validateLyricWords, MAX_WORDS, MAX_SONG_WORDS } from '../engine/lyricsTimelineEngine';
import type { TimelineEvent } from '../types/lyrics';

describe('word segmentation', () => {
  it('splits on whitespace and preserves punctuation', () => {
    expect(segmentLine("Don't stop, believing — ok?")).toEqual(["Don't", 'stop,', 'believing', '—', 'ok?']);
  });
  it('handles Unicode, emoji, and CJK without spaces', () => {
    expect(segmentLine('Привет, мир!')).toEqual(['Привет,', 'мир!']);
    expect(segmentLine('🌙 night')).toEqual(['🌙', 'night']);
    const jp = segmentLine('今日は晴れです。');
    expect(jp.length).toBeGreaterThan(1);
    expect(jp.join('')).toBe('今日は晴れです。');
  });
  it('is empty for blank input and chunks absurdly long tokens', () => {
    expect(segmentLine('   ')).toEqual([]);
    expect(segmentLine('a'.repeat(100)).every((w) => w.length <= 48)).toBe(true);
  });
});

describe('LRC -> word timeline', () => {
  const lrc = '[00:10.00]one two three four\n[00:14.00]five six\n[00:20.00]seven';
  it('interpolates words inside the line interval, in order, deterministically', () => {
    const a = buildFromLrc(lrc);
    const b = buildFromLrc(lrc);
    expect(a.words).toEqual(b.words);
    expect(a.words.map((w) => w.text)).toEqual(['one', 'two', 'three', 'four', 'five', 'six', 'seven']);
    expect(a.words[0].time).toBe(10);
    expect(a.words[3].time).toBeLessThan(14);
    expect(a.words[4].time).toBe(14);
    for (let i = 1; i < a.words.length; i++) expect(a.words[i].time).toBeGreaterThan(a.words[i - 1].time);
  });
  it('labels line-timestamped input as estimated, never exact', () => {
    expect(buildFromLrc(lrc).timingMode).toBe('line-estimated');
  });
  it('uses real word timestamps when supplied and labels them exact', () => {
    const r = buildFromLrc('[00:10.00]<00:10.00>a <00:10.40>b\n[00:12.00]<00:12.00>c');
    expect(r.timingMode).toBe('word-exact');
    expect(r.words.map((w) => w.time)).toEqual([10, 10.4, 12]);
    expect(buildFromLrc('[00:10.00]<00:10.00>a <00:10.40>b\n[00:12.00]plain words').timingMode).toBe('mixed');
  });
  it('spreads duplicate timestamps instead of stacking them', () => {
    const r = buildFromLrc('[00:10.00]first line\n[00:10.00]second line\n[00:20.00]x');
    const t = r.words.map((w) => w.time);
    expect(new Set(t).size).toBe(t.length);
    expect(r.words.map((w) => w.text).slice(0, 4)).toEqual(['first', 'line', 'second', 'line']);
  });
  it('does not stretch words across a long instrumental gap', () => {
    const r = buildFromLrc('[00:10.00]hi there\n[01:40.00]end');
    expect(r.words[1].time).toBeLessThan(13);
  });
  it('skips empty lines and reports failure for garbage', () => {
    expect(buildFromLrc('[00:01.00]\n[00:02.00]word').words.map((w) => w.text)).toEqual(['word']);
    expect(buildFromLrc('nonsense').ok).toBe(false);
    expect(buildFromLrc('[00:01.00]').ok).toBe(false);
  });
  it('splits long songs into bounded scenes on line boundaries', () => {
    const text = Array.from({ length: 40 }, (_, i) => `[${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}.00]alpha beta gamma delta epsilon zeta`).join('\n');
    const r = buildFromLrc(text);
    expect(r.groups[0]).toBe(0);
    expect(r.groups.length).toBeGreaterThan(5);
    const sizes = r.groups.map((g, i) => (r.groups[i + 1] ?? r.words.length) - g);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(SCENE_MAX_WORDS);
    expect(computeGroups([], [])).toEqual([]);
  });
});

describe('plain text -> timeline', () => {
  it('is labelled unsynchronized and uses the configured pace', () => {
    const r = buildFromPlainText('one two\n\nthree', { paceWpm: 60 });
    expect(r.timingMode).toBe('unsynchronized');
    expect(r.words.map((w) => w.time)).toEqual([0, 1, 3.5]);
  });
  it('can spread over a known duration and clamps silly pace values', () => {
    expect(buildFromPlainText('a b c d', { spreadOverS: 8 }).words.map((w) => w.time)).toEqual([0, 2, 4, 6]);
    expect(buildFromPlainText('a b', { paceWpm: 100000 }).words[1].time).toBeCloseTo(0.2);
    expect(buildFromPlainText('').ok).toBe(false);
  });
});

describe('timeline engine: external sync', () => {
  const make = () => {
    const t = new LyricsTimelineEngine();
    const events: TimelineEvent[] = [];
    t.subscribe((e) => events.push(e));
    const words = Array.from({ length: 10 }, (_, i) => ({ text: `w${i}`, time: i * 2 }));
    t.load({ id: 's', title: 's', words, groups: [0, 5] });
    return { t, events };
  };
  it('keeps scene groups and validates them', () => {
    const { events } = make();
    expect(events.find((e) => e.type === 'load')).toMatchObject({ groups: [0, 5] });
    const t = new LyricsTimelineEngine();
    const seen: number[][] = [];
    t.subscribe((e) => e.type === 'load' && seen.push(e.groups));
    t.load({ id: 'x', title: 'x', words: [{ text: 'a', time: 0 }], groups: [0, 9] });
    t.load({ id: 'y', title: 'y', words: [{ text: 'a', time: 0 }], groups: [3] });
    expect(seen).toEqual([[0], [0]]);
  });
  it('seeks to the right word and resumes without replaying', () => {
    const { t, events } = make();
    t.syncTo(7, true);
    expect(events.filter((e) => e.type === 'seek').pop()).toMatchObject({ index: 3 });
    expect(t.getSnapshot().state).toBe('playing');
    events.length = 0;
    t.update(500); // 7.5 s: nothing new yet
    t.update(600); // 8.1 s: w4
    expect(events.filter((e) => e.type === 'reveal')).toHaveLength(1);
  });
  it('ignores small drift but corrects big jumps', () => {
    const { t, events } = make();
    t.syncTo(4, true);
    events.length = 0;
    t.syncTo(4.5, true);
    expect(events.some((e) => e.type === 'seek')).toBe(false);
    t.syncTo(15, true);
    expect(events.some((e) => e.type === 'seek')).toBe(true);
  });
  it('pausing freezes progression and resuming continues from the position', () => {
    const { t, events } = make();
    t.syncTo(4, true);
    t.syncTo(4, false);
    expect(t.getSnapshot().state).toBe('paused');
    events.length = 0;
    t.update(5000);
    expect(events.filter((e) => e.type === 'reveal')).toHaveLength(0);
    t.syncTo(4, true);
    t.update(1000);
    t.update(1000); // update() caps one step at 1 s
    expect(events.filter((e) => e.type === 'reveal')).toHaveLength(1);
  });
  it('seeking backwards re-reveals from the new position', () => {
    const { t, events } = make();
    t.syncTo(15, true);
    t.syncTo(3, true);
    expect(events.filter((e) => e.type === 'seek').pop()).toMatchObject({ index: 1 });
  });
  it('clear() drops the sequence and freeRun follows play/pause only', () => {
    const { t } = make();
    t.freeRun(true);
    expect(t.getSnapshot().state).toBe('playing');
    t.freeRun(false);
    expect(t.getSnapshot().state).toBe('paused');
    t.clear();
    expect(t.hasWords()).toBe(false);
    t.freeRun(true);
    expect(t.getSnapshot().state).toBe('idle');
  });
  it('song-sized sequences need an explicit cap; demo sequences keep the old limit', () => {
    const many = Array.from({ length: 900 }, (_, i) => ({ text: 'w', time: i }));
    expect(validateLyricWords(many).words).toHaveLength(MAX_WORDS);
    expect(validateLyricWords(many, MAX_SONG_WORDS).words).toHaveLength(900);
  });
});
