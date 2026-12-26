import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { PlaybackController, formatClock, primaryAction } from '../engine/playbackController';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';
import type { TimelineEvent } from '../types/lyrics';

const SEQ = {
  id: 't',
  title: 't',
  words: [
    { text: 'a', time: 0 },
    { text: 'b', time: 1 },
    { text: 'c', time: 2 },
    { text: 'd', time: 4 },
  ],
};
const setup = () => {
  const timeline = new LyricsTimelineEngine();
  timeline.load(SEQ);
  const events: TimelineEvent[] = [];
  timeline.subscribe((e) => events.push(e));
  return { timeline, controller: new PlaybackController(timeline), events };
};
/** Advances the clock like the frame loop does: many small steps (a single step is clamped to 1 s). */
const advance = (t: LyricsTimelineEngine, ms: number, step = 50) => {
  for (let left = ms; left > 0; left -= step) t.update(Math.min(step, left));
};
const reveals = (events: TimelineEvent[]) => events.filter((e) => e.type === 'reveal').length;

describe('playback: initial / idle', () => {
  it('starts idle at 0:00 with the real duration and does not play by itself', () => {
    const { timeline, controller } = setup();
    timeline.update(5000); // a frame loop running while idle must not advance anything
    const p = controller.getProgress();
    expect(p).toMatchObject({ state: 'idle', elapsedS: 0, durationS: 4, fraction: 0 });
  });
  it('the bundled demo has a sensible, non-zero duration', () => {
    const t = new LyricsTimelineEngine();
    t.load(DEFAULT_SEQUENCE);
    expect(t.getDuration()).toBeGreaterThan(20);
  });
});

describe('playback: play / pause / resume', () => {
  it('play starts the sequence', () => {
    const { timeline, controller } = setup();
    controller.play();
    expect(timeline.getSnapshot().state).toBe('playing');
    advance(timeline, 1100);
    expect(controller.getProgress().elapsedS).toBeCloseTo(1.1, 5);
  });
  it('pause freezes the clock and keeps the current words (no reset, no new reveals)', () => {
    const { timeline, controller, events } = setup();
    controller.play();
    advance(timeline, 1500);
    const before = { ...controller.getProgress() };
    const revealed = reveals(events);
    controller.pause();
    advance(timeline, 10_000);
    expect(controller.getProgress()).toEqual({ ...before, state: 'paused' });
    expect(reveals(events)).toBe(revealed);
    expect(events.some((e) => e.type === 'reset')).toBe(true); // only the one from start()
    expect(events.filter((e) => e.type === 'reset')).toHaveLength(1);
  });
  it('resume continues from the same position without replaying words', () => {
    const { timeline, controller, events } = setup();
    controller.play();
    advance(timeline, 1500); // a, b revealed
    controller.pause();
    controller.play(); // resume
    expect(timeline.getSnapshot().state).toBe('playing');
    expect(events.filter((e) => e.type === 'reset')).toHaveLength(1);
    advance(timeline, 600); // t=2.1 -> c
    expect(reveals(events)).toBe(3);
    expect(controller.getProgress().elapsedS).toBeCloseTo(2.1, 5);
  });
  it('toggle alternates play and pause; pausing when not playing is harmless', () => {
    const { timeline, controller } = setup();
    controller.pause();
    expect(timeline.getSnapshot().state).toBe('idle');
    controller.toggle();
    expect(timeline.getSnapshot().state).toBe('playing');
    controller.toggle();
    expect(timeline.getSnapshot().state).toBe('paused');
    controller.toggle();
    expect(timeline.getSnapshot().state).toBe('playing');
  });
  it('play while already playing does not restart', () => {
    const { timeline, controller } = setup();
    controller.play();
    advance(timeline, 1200);
    controller.play();
    expect(controller.getProgress().elapsedS).toBeCloseTo(1.2, 5);
  });
});

describe('playback: restart', () => {
  it('goes back to 0:00 and plays, from any state', () => {
    for (const prep of [
      () => undefined,
      (c: PlaybackController, t: LyricsTimelineEngine) => { c.play(); advance(t, 1500); },
      (c: PlaybackController, t: LyricsTimelineEngine) => { c.play(); advance(t, 1500); c.pause(); },
      (c: PlaybackController, t: LyricsTimelineEngine) => { c.play(); advance(t, 4500); },
    ]) {
      const { timeline, controller, events } = setup();
      prep(controller, timeline);
      events.length = 0;
      controller.restart();
      expect(events.some((e) => e.type === 'reset')).toBe(true);
      expect(controller.getProgress()).toMatchObject({ state: 'playing', elapsedS: 0 });
      advance(timeline, 1100);
      expect(reveals(events)).toBe(2); // a, b again
    }
  });
});

describe('playback: progress synchronisation', () => {
  it('progress equals timeline time / duration, monotonic, and never exceeds 1', () => {
    const { timeline, controller } = setup();
    controller.play();
    let last = -1;
    for (let i = 0; i < 400; i++) {
      timeline.update(16.7);
      const p = controller.getProgress();
      expect(p.fraction).toBeGreaterThanOrEqual(last);
      expect(p.fraction).toBeLessThanOrEqual(1);
      expect(p.elapsedS).toBeCloseTo(Math.min(timeline.getTime(), 4), 9);
      last = p.fraction;
    }
  });
  it('follows playback speed', () => {
    const { timeline, controller } = setup();
    timeline.setSpeed(2);
    controller.play();
    advance(timeline, 500);
    expect(controller.getProgress().elapsedS).toBeCloseTo(1, 5);
  });
  it('ignores NaN / negative clock steps', () => {
    const { timeline, controller } = setup();
    controller.play();
    timeline.update(NaN);
    timeline.update(-50);
    expect(controller.getProgress().elapsedS).toBe(0);
  });
});

describe('playback: completion', () => {
  it('reaches complete at the last word with elapsed == total, fraction 1, and holds', () => {
    const { timeline, controller, events } = setup();
    controller.play();
    for (let i = 0; i < 60; i++) timeline.update(100);
    expect(controller.getProgress()).toEqual({ state: 'complete', elapsedS: 4, durationS: 4, fraction: 1 });
    expect(events.filter((e) => e.type === 'complete')).toHaveLength(1);
    expect(reveals(events)).toBe(4);
    advance(timeline, 5000);
    expect(events.filter((e) => e.type === 'complete')).toHaveLength(1); // no repeat, no auto-loop
    expect(timeline.getSnapshot().state).toBe('complete');
  });
  it('play after completion replays from the start', () => {
    const { timeline, controller } = setup();
    controller.play();
    for (let i = 0; i < 60; i++) timeline.update(100);
    expect(primaryAction(timeline.getSnapshot().state)).toBe('replay');
    controller.play();
    expect(controller.getProgress()).toMatchObject({ state: 'playing', elapsedS: 0 });
  });
});

describe('playback helpers', () => {
  it('primaryAction maps every state', () => {
    expect(primaryAction('idle')).toBe('play');
    expect(primaryAction('playing')).toBe('pause');
    expect(primaryAction('paused')).toBe('resume');
    expect(primaryAction('complete')).toBe('replay');
  });
  it('formatClock renders m:ss and survives bad input', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(9.9)).toBe('0:09');
    expect(formatClock(65)).toBe('1:05');
    expect(formatClock(600)).toBe('10:00');
    for (const bad of [NaN, -3, Infinity]) expect(formatClock(bad)).toBe('0:00');
  });
});
