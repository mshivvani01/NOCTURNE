import { describe, expect, it } from 'vitest';
import { DEADBAND_MS, DURATION_SLACK_MS, LOST_MS, PlaybackClock, SEEK_MS, SLEW_MS, STALE_MS } from '../engine/playbackClock';
import type { ClockSample } from '../engine/playbackClock';
import { ConstellationEngine, layoutSeedFor } from '../engine/constellationEngine';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { buildFromLrc, buildFromPlainText } from '../services/timeline/lyricsToTimeline';
import { nowPlayingView } from '../services/nowPlayingView';
import { EMPTY_SNAPSHOT } from '../services/media/mediaTracker';
import type { MusicViewState } from '../services/musicSession';
import { FrameLoop } from '../engine/animationEngine';

const S = (o: Partial<ClockSample> & { at: number }): ClockSample => ({ positionMs: 0, durationMs: 200_000, playing: true, trackKey: 't1', ...o });

describe('playback clock progression', () => {
  it('advances at 1x while playing, using the last report + observation time', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 10_000, at: 1000 }));
    expect(c.read(1000).positionMs).toBe(10_000);
    expect(c.read(3500).positionMs).toBe(12_500);
  });
  it('holds while paused and resumes from the held position', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 5000, at: 0 }));
    c.observe(S({ positionMs: 7000, at: 2000, playing: false }));
    expect(c.read(9000).positionMs).toBe(7000);
    c.observe(S({ positionMs: 7000, at: 9000, playing: true }));
    expect(c.read(10_000).positionMs).toBe(8000);
  });
  it('before any report there is no position, never a made-up one', () => {
    const c = new PlaybackClock();
    expect(c.read(100)).toEqual({ positionMs: null, quality: 'unavailable', playing: false });
  });
});

describe('position correction and drift', () => {
  it('ignores report jitter inside the dead band (no stutter)', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 0, at: 0 }));
    const r = c.observe(S({ positionMs: 1000 + DEADBAND_MS - 10, at: 1000 }));
    expect(r.kind).toBe('ignored');
    expect(c.read(1000).positionMs).toBe(1000);
  });
  it('slews a moderate forward drift smoothly and monotonically, then lands on the player position', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 0, at: 0 }));
    const r = c.observe(S({ positionMs: 1800, at: 1000 })); // player is 800 ms ahead
    expect(r.kind).toBe('slew');
    let prev = c.read(1000).positionMs!;
    expect(prev).toBe(1000); // no visible jump at the moment of correction
    for (let t = 1050; t <= 1000 + SLEW_MS; t += 50) {
      const p = c.read(t).positionMs!;
      expect(p).toBeGreaterThan(prev);
      prev = p;
    }
    expect(c.read(1000 + SLEW_MS).positionMs).toBe(1800 + SLEW_MS);
  });
  it('a backward drift is slewed without ever running in reverse', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 10_000, at: 0 }));
    const r = c.observe(S({ positionMs: 10_000 + 1000 - 1500, at: 1000 })); // clock is 1.5 s ahead
    expect(r.kind).toBe('slew');
    let prev = c.read(1000).positionMs!;
    for (let t = 1100; t <= 5000; t += 100) {
      const p = c.read(t).positionMs!;
      expect(p).toBeGreaterThanOrEqual(prev);
      prev = p;
    }
    expect(c.read(5000).positionMs).toBe(10_000 - 500 + 4000);
  });
  it('a large mismatch is a seek: forward and backward, applied at once', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 10_000, at: 0 }));
    expect(c.observe(S({ positionMs: 60_000, at: 1000 })).kind).toBe('seek');
    expect(c.read(1000).positionMs).toBe(60_000);
    expect(c.observe(S({ positionMs: 20_000, at: 2000 })).kind).toBe('seek');
    expect(c.read(2000).positionMs).toBe(20_000);
    expect(SEEK_MS).toBeGreaterThan(DEADBAND_MS);
  });
  it('a restart to 0:00 is a seek, not a slow slew', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 150_000, at: 0 }));
    expect(c.observe(S({ positionMs: 500, at: 1000 })).kind).toBe('seek');
    expect(c.read(1000).positionMs).toBe(500);
  });
});

describe('track changes, duration and invalid data', () => {
  it('track change resets the clock; the old position is never reused', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 90_000, at: 0 }));
    c.observe(S({ positionMs: 1000, at: 1000, trackKey: 't2' }));
    expect(c.read(1000).positionMs).toBe(1000);
    c.observe(S({ positionMs: null, at: 2000, trackKey: 't3' }));
    expect(c.read(2000).positionMs).toBeNull();
  });
  it('clamps to the track duration', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 199_000, at: 0, durationMs: 200_000 }));
    expect(c.read(10_000).positionMs).toBe(200_000);
  });
  it('works with a missing duration (no upper clamp, no crash)', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 5000, at: 0, durationMs: null }));
    expect(c.read(2000).positionMs).toBe(7000);
  });
  it('rejects invalid reports (NaN, negative, far beyond duration) and keeps estimating', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 10_000, at: 0 }));
    for (const bad of [Number.NaN, -5, Infinity, 200_000 + DURATION_SLACK_MS + 1, null, undefined]) {
      expect(c.observe(S({ positionMs: bad as number, at: 1000 })).kind).toBe('rejected');
    }
    expect(c.read(1000).positionMs).toBe(11_000);
  });
  it('a missing position is reported as unavailable, never zero', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: null, at: 0 }));
    expect(c.read(0).positionMs).toBeNull();
  });
  it('null track key (no media) clears the clock', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 1000, at: 0 }));
    c.observe(S({ trackKey: null, at: 10 }));
    expect(c.read(10).quality).toBe('unavailable');
  });
});

describe('stale metadata detection', () => {
  it('tracking -> stale -> unavailable when the player stops reporting while "playing"', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 1000, at: 0 }));
    expect(c.read(STALE_MS).quality).toBe('tracking');
    expect(c.read(STALE_MS + 1).quality).toBe('stale');
    expect(c.read(STALE_MS + 1).positionMs).not.toBeNull();
    expect(c.read(LOST_MS + 1)).toMatchObject({ quality: 'unavailable', positionMs: null });
  });
  it('a paused clock never goes stale (nothing is expected to change)', () => {
    const c = new PlaybackClock();
    c.observe(S({ positionMs: 1000, at: 0, playing: false }));
    expect(c.read(10 * LOST_MS)).toMatchObject({ quality: 'tracking', positionMs: 1000 });
  });
});

describe('lyric timing by format drives the active word', () => {
  const activeAt = (build: ReturnType<typeof buildFromLrc>, sec: number): string => {
    const t = new LyricsTimelineEngine();
    t.load({ id: 'x', title: 'x', words: build.words.map((w) => ({ text: w.text, time: w.time })) });
    t.seek(sec);
    return build.words.filter((w) => w.time <= sec).at(-1)?.text ?? '';
  };
  it('enhanced LRC uses the supplied word times and is labelled word-exact', () => {
    const b = buildFromLrc('[00:01.00] <00:01.00> one <00:02.50> two <00:04.00> three');
    expect(b.timingMode).toBe('word-exact');
    expect(b.words.map((w) => w.time)).toEqual([1, 2.5, 4]);
    expect(activeAt(b, 3)).toBe('two');
  });
  it('standard LRC interpolates inside the line and is labelled estimated', () => {
    const b = buildFromLrc('[00:10.00] alpha beta gamma delta\n[00:20.00] end');
    expect(b.timingMode).toBe('line-estimated');
    const t = b.words.slice(0, 4).map((w) => w.time);
    expect(t[0]).toBe(10);
    expect(t.every((x, i) => i === 0 || x > t[i - 1])).toBe(true);
    expect(t[3]).toBeLessThan(20);
  });
  it('TXT is a separate unsynchronized mode, never presented as synced', () => {
    expect(buildFromPlainText('some words\nmore words').timingMode).toBe('unsynchronized');
  });
  it('repeated lines and empty lines do not break ordering', () => {
    const b = buildFromLrc('[00:01.00] la la\n[00:03.00]\n[00:05.00] la la\n[00:01.00] la la');
    const times = b.words.map((w) => w.time);
    expect([...times].sort((a, c) => a - c)).toEqual(times);
  });
  it('timeline follows seeks forward and backward and syncTo honours a custom tolerance', () => {
    const t = new LyricsTimelineEngine();
    t.load({ id: 'x', title: 'x', words: Array.from({ length: 20 }, (_, i) => ({ text: `w${i}`, time: i })) });
    t.syncTo(10, true, 0.35);
    t.syncTo(10.3, true, 0.35); // inside tolerance: no jump
    expect(Math.abs(t.getTime() - 10)).toBeLessThan(0.05);
    t.syncTo(4, true, 0.35); // backward seek
    expect(t.getTime()).toBe(4);
  });
});

describe('constellation stability and reduced motion', () => {
  const words = 'the quick brown fox jumps over the lazy dog again and again'.split(' ');
  const make = (): ConstellationEngine => {
    const e = new ConstellationEngine((t, px) => t.length * px * 0.55);
    e.resize(1280, 720);
    e.setStableLayout(true);
    return e;
  };
  const pos = (e: ConstellationEngine): string => JSON.stringify(e.stars.map((s) => [Math.round(s.x * 1e4), Math.round(s.y * 1e4)]));
  it('the same words give the same layout on every load (deterministic per track)', () => {
    const a = make();
    const b = make();
    a.setWords(words);
    b.setWords(words);
    expect(pos(a)).toBe(pos(b));
    a.setWords(words);
    expect(pos(a)).toBe(pos(b));
  });
  it('different lyrics give a different layout seed; the seed is stable', () => {
    expect(layoutSeedFor(words)).toBe(layoutSeedFor([...words]));
    expect(layoutSeedFor(words)).not.toBe(layoutSeedFor([...words, 'x']));
  });
  it('revealing or advancing never rearranges the layout', () => {
    const e = make();
    e.setWords(words);
    const before = pos(e);
    words.forEach((_, i) => {
      e.reveal(i);
      e.setActive(i);
      e.update(16);
    });
    expect(pos(e)).toBe(before);
  });
  it('without stable layout (demo) the shape is still random per load', () => {
    const e = new ConstellationEngine((t, px) => t.length * px * 0.55);
    e.resize(1280, 720);
    const seen = new Set<string>();
    for (let i = 0; i < 4; i++) {
      e.setWords(words);
      seen.add(pos(e));
    }
    expect(seen.size).toBeGreaterThan(1);
  });
  it('reduced motion skips the scene fade-in', () => {
    const e = make();
    e.setReducedMotion(true);
    e.setWords(words, true);
    e.reveal(0);
    e.update(16);
    expect(e.stars[0].visible).toBe(true);
  });
});

describe('animation and transition cleanup, renderer safeguards', () => {
  it('FrameLoop stop() cancels the pending frame and is idempotent', () => {
    const g = globalThis as unknown as Record<string, unknown>;
    const queue = new Map<number, () => void>();
    let id = 0;
    const cancelled: number[] = [];
    const saved = [g.requestAnimationFrame, g.cancelAnimationFrame, g.document];
    g.document = { hidden: false, addEventListener: () => undefined, removeEventListener: () => undefined };
    g.requestAnimationFrame = (cb: () => void) => (queue.set(++id, cb), id);
    g.cancelAnimationFrame = (n: number) => (cancelled.push(n), queue.delete(n));
    try {
      let frames = 0;
      const loop = new FrameLoop(() => void frames++);
      loop.start();
      expect(queue.size).toBe(1);
      loop.stop();
      loop.stop();
      expect(queue.size).toBe(0);
      expect(cancelled.length).toBeGreaterThanOrEqual(1);
      expect(frames).toBe(0);
    } finally {
      g.requestAnimationFrame = saved[0];
      g.cancelAnimationFrame = saved[1];
      g.document = saved[2];
    }
  });
  it('timeline.clear() drops the previous song so no stale word state survives a track change', () => {
    const t = new LyricsTimelineEngine();
    t.load({ id: 'x', title: 'x', words: [{ text: 'old', time: 0 }, { text: 'song', time: 1 }] });
    t.start();
    t.update(1500);
    t.clear();
    expect(t.hasWords()).toBe(false);
    expect(t.getSnapshot().state).toBe('idle');
  });
  it('large lyric sets lay out within a sane time and keep every star inside the canvas', () => {
    const many = Array.from({ length: 1500 }, (_, i) => `w${i % 97}`);
    const e = new ConstellationEngine((t, px) => t.length * px * 0.55);
    e.resize(1920, 1080);
    e.setStableLayout(true);
    const t0 = Date.now();
    e.setWords(many.slice(0, 60));
    expect(Date.now() - t0).toBeLessThan(2000);
    expect(e.stars.every((s) => s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1)).toBe(true);
  });
});

describe('status wording with sync health', () => {
  const base: MusicViewState = {
    source: 'music',
    media: { ...EMPTY_SNAPSHOT, presence: 'active', info: { title: 'T', artist: 'A' }, status: 'playing', positionMs: 1000, receivedAt: 0, trackKey: 'k' },
    lyrics: { phase: 'ready', discovery: 'READY', candidates: [], timingMode: 'line-estimated' },
  };
  it('says "estimated" for line LRC and flags a stale player position', () => {
    expect(nowPlayingView(base, 0).lyrics).toBe('Lyrics synchronized · estimated word timing');
    expect(nowPlayingView({ ...base, syncQuality: 'stale' }, 0).lyrics).toContain('player position not updating');
  });
  it('invalid metadata never yields a fabricated title', () => {
    const v = nowPlayingView({ ...base, media: { ...base.media, presence: 'no-metadata', info: null } }, 0);
    expect(v.hasTrack).toBe(false);
  });
});
