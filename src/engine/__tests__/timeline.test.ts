import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine, validateLyricWords } from '../lyricsTimelineEngine';
import type { TimelineEvent } from '../../types/lyrics';

const seq = (words: unknown) => ({ id: 't', title: 't', words });

describe('validateLyricWords', () => {
  it('rejects non-arrays and empty input', () => {
    expect(validateLyricWords('nope').ok).toBe(false);
    expect(validateLyricWords([]).ok).toBe(false);
  });
  it('drops empty entries and infers missing timestamps', () => {
    const r = validateLyricWords([{ text: 'a', time: 0 }, { text: '  ' }, { text: 'b' }, { text: 'c', time: NaN }, 42, null]);
    expect(r.words.map((w) => w.text)).toEqual(['a', 'b', 'c']);
    expect(r.words.map((w) => w.time)).toEqual([0, 0.6, 1.2]);
    expect(r.warnings.length).toBeGreaterThan(0);
  });
  it('sorts out-of-order timestamps', () => {
    const r = validateLyricWords([{ text: 'b', time: 2 }, { text: 'a', time: 1 }]);
    expect(r.words.map((w) => w.text)).toEqual(['a', 'b']);
  });
});

describe('LyricsTimelineEngine', () => {
  const make = () => {
    const t = new LyricsTimelineEngine();
    const events: TimelineEvent[] = [];
    t.subscribe((e) => events.push(e));
    t.load(seq([{ text: 'a', time: 0 }, { text: 'b', time: 1 }, { text: 'c', time: 2 }]));
    return { t, events };
  };
  const reveals = (events: TimelineEvent[]) => events.filter((e) => e.type === 'reveal').map((e) => (e as { index: number }).index);

  it('reveals words sequentially at their timestamps', () => {
    const { t, events } = make();
    t.start();
    t.update(10);
    expect(reveals(events)).toEqual([0]);
    t.update(1000);
    expect(reveals(events)).toEqual([0, 1]);
    t.update(1000);
    expect(reveals(events)).toEqual([0, 1, 2]);
    expect(t.getSnapshot().state).toBe('complete');
    expect(events.some((e) => e.type === 'complete')).toBe(true);
  });
  it('pauses and resumes without losing progress', () => {
    const { t, events } = make();
    t.start();
    t.update(500);
    t.pause();
    t.update(5000);
    expect(reveals(events)).toEqual([0]);
    t.resume();
    t.update(600);
    expect(reveals(events)).toEqual([0, 1]);
  });
  it('speed scales time and reset rewinds', () => {
    const { t, events } = make();
    t.setSpeed(2);
    t.start();
    t.update(1000); // 2s of timeline
    expect(reveals(events)).toEqual([0, 1, 2]);
    t.reset();
    expect(t.getSnapshot()).toMatchObject({ state: 'idle', revealed: 0 });
  });
  it('keeps the previous sequence when new data is invalid', () => {
    const { t } = make();
    expect(t.load(seq('bad')).ok).toBe(false);
    expect(t.getSnapshot().total).toBe(3);
  });
});

describe('timeline robustness', () => {
  const reveals = (events: TimelineEvent[]) => events.filter((e) => e.type === 'reveal').map((e) => (e as { index: number }).index);

  it('inferred timestamps never reorder words around a later timed word', () => {
    const r = validateLyricWords([{ text: 'a', time: 0 }, { text: 'b' }, { text: 'c' }, { text: 'd', time: 0.3 }]);
    expect(r.words.map((w) => w.text)).toEqual(['a', 'b', 'c', 'd']);
    expect(r.words.every((w, i, arr) => i === 0 || w.time >= arr[i - 1].time)).toBe(true);
  });
  it('leading untimed words start at zero and stay in order', () => {
    const r = validateLyricWords([{ text: 'a' }, { text: 'b' }, { text: 'c', time: 0.5 }]);
    expect(r.words.map((w) => w.text)).toEqual(['a', 'b', 'c']);
    expect(r.words[0].time).toBe(0);
    expect(r.words[1].time).toBeLessThanOrEqual(0.5);
  });
  it('accepts plain strings and truncates absurdly long words', () => {
    const r = validateLyricWords(['one', 'two', 'x'.repeat(500)]);
    expect(r.ok).toBe(true);
    expect(r.words[2].text.length).toBeLessThanOrEqual(48);
  });
  it('does not drift: many small steps equal one big step', () => {
    const run = (steps: number[]) => {
      const t = new LyricsTimelineEngine();
      const ev: TimelineEvent[] = [];
      t.subscribe((e) => ev.push(e));
      t.load(seq(Array.from({ length: 50 }, (_, i) => ({ text: `w${i}`, time: i * 0.6 }))));
      t.start();
      steps.forEach((s) => t.update(s));
      return reveals(ev).length;
    };
    const fine = run(Array.from({ length: 1000 }, () => 16.6667)); // ~16.67 s
    const coarse = run([...Array.from({ length: 16 }, () => 1000), 666.7]);
    expect(fine).toBe(coarse);
  });
  it('ignores NaN / negative steps and tolerates sleep-sized jumps', () => {
    const { t, events } = (() => {
      const t = new LyricsTimelineEngine();
      const events: TimelineEvent[] = [];
      t.subscribe((e) => events.push(e));
      t.load(seq([{ text: 'a', time: 0.5 }, { text: 'b', time: 1 }]));
      return { t, events };
    })();
    t.start();
    t.update(NaN);
    t.update(-50);
    expect(reveals(events)).toEqual([]);
    t.update(1e9);
    expect(reveals(events).length).toBeGreaterThanOrEqual(1);
  });
  it('clamps speed and recovers from NaN speed', () => {
    const t = new LyricsTimelineEngine();
    t.setSpeed(999);
    expect(t.speed).toBe(4);
    t.setSpeed(0);
    expect(t.speed).toBe(0.1);
    t.setSpeed(NaN);
    expect(t.speed).toBe(1);
  });
  it('speed changes mid-run apply to the remaining time only', () => {
    const t = new LyricsTimelineEngine();
    const ev: TimelineEvent[] = [];
    t.subscribe((e) => ev.push(e));
    t.load(seq([{ text: 'a', time: 0 }, { text: 'b', time: 2 }, { text: 'c', time: 4 }]));
    t.start();
    t.update(1000); // 1s
    t.setSpeed(2);
    t.update(500); // +1s => 2s total
    expect(reveals(ev)).toEqual([0, 1]);
  });
  it('start() after completion restarts cleanly and dispose() stops events', () => {
    const t = new LyricsTimelineEngine();
    const ev: TimelineEvent[] = [];
    t.subscribe((e) => ev.push(e));
    t.load(seq([{ text: 'a', time: 0 }]));
    t.start();
    t.update(10);
    expect(t.getSnapshot().state).toBe('complete');
    t.start();
    expect(t.getSnapshot()).toMatchObject({ state: 'playing', revealed: 0 });
    t.dispose();
    const before = ev.length;
    t.update(1000);
    expect(ev.length).toBe(before);
  });
});
