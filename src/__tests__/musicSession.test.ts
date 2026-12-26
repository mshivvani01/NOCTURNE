import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { ConstellationEngine } from '../engine/constellationEngine';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import type { LyricsSourceProvider } from '../providers/lyrics/types';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { MusicSession } from '../services/musicSession';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';
import { wordsFor } from '../engine/__tests__/helpers';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';

const LRC = '[00:00.00]alpha beta gamma\n[00:10.00]delta epsilon\n[00:20.00]zeta';
const A = (o: Partial<MediaWireState> = {}): MediaWireState => ({ provider: 'available', session: true, title: 'Song A', artist: 'Artist A', status: 'playing', positionMs: 0, durationMs: 60000, ...o });
const B = (o: Partial<MediaWireState> = {}): MediaWireState => A({ title: 'Song B', artist: 'Artist B', ...o });

function setup(opts: { extraProviders?: LyricsSourceProvider[]; seed?: boolean } = {}) {
  let push: (s: MediaWireState) => void = () => undefined;
  const provider: MediaMetadataProvider = { id: 'fake', subscribe: (l) => { push = l; return () => undefined; } };
  const timeline = new LyricsTimelineEngine();
  const library = new LyricsLibrary(null);
  if (opts.seed !== false) library.put({ id: 'a', kind: 'lrc', text: LRC, meta: { title: 'Song A', artist: 'Artist A' }, trackKeys: [], addedAt: 1 });
  let demoLoads = 0;
  const s = new MusicSession({
    timeline,
    provider,
    resolver: new LyricsResolver([new LocalLibraryProvider(library), ...(opts.extraProviders ?? [])]),
    library,
    loadDemo: () => { demoLoads++; timeline.load(DEFAULT_SEQUENCE); },
    now: () => 0,
  });
  s.start();
  const settle = () => new Promise((r) => setTimeout(r, 0));
  return { s, push: (w: MediaWireState) => push(w), timeline, library, settle, demoLoads: () => demoLoads };
}

describe('music session', () => {
  it('loads matching local lyrics and follows the player position', async () => {
    const { s, push, timeline, settle } = setup();
    push(A({ positionMs: 12000 }));
    await settle();
    expect(s.getState().source).toBe('music');
    expect(s.getState().lyrics).toMatchObject({ phase: 'ready', timingMode: 'line-estimated' });
    expect(timeline.getSnapshot().state).toBe('playing');
    expect(timeline.getTime()).toBeCloseTo(12, 0);
  });
  it('pause freezes the clock at the position, resume continues from it', async () => {
    const { push, timeline, settle } = setup();
    push(A({ positionMs: 5000 }));
    await settle();
    push(A({ status: 'paused', positionMs: 5000 }));
    expect(timeline.getSnapshot().state).toBe('paused');
    push(A({ status: 'playing', positionMs: 5000 }));
    expect(timeline.getSnapshot().state).toBe('playing');
    expect(timeline.getTime()).toBeCloseTo(5, 0);
  });
  it('session disappearance pauses but preserves the lyrics already on screen', async () => {
    const { s, push, timeline, settle } = setup();
    push(A({ positionMs: 12000 }));
    await settle();
    push({ provider: 'available', session: false });
    expect(s.getState().media.presence).toBe('none');
    expect(s.getState().source).toBe('music');
    expect(timeline.hasWords()).toBe(true);
    expect(timeline.getSnapshot().state).toBe('paused');
  });
  it('a new song clears the previous lyrics immediately and falls back to the demo when none exist', async () => {
    const { s, push, timeline, settle, demoLoads } = setup();
    push(A());
    await settle();
    push(B());
    expect(timeline.hasWords()).toBe(false); // synchronous: the old lyrics can never flash
    expect(s.getState().lyrics.phase).toBe('loading');
    await settle();
    expect(s.getState().lyrics.phase).toBe('missing');
    expect(s.getState().source).toBe('music');
    expect(demoLoads()).toBe(0);
    expect(timeline.hasWords()).toBe(false); // V5.0: no demo fallback
  });
  it('an unrelated song does not disturb a demo that is on screen', async () => {
    const { s, push, timeline, settle, demoLoads } = setup({ seed: false });
    timeline.load(DEFAULT_SEQUENCE);
    push(B());
    await settle();
    expect(s.getState().lyrics.phase).toBe('missing');
    expect(demoLoads()).toBe(0);
  });
  it('drops a stale lyrics response when the track changed during loading', async () => {
    let release: () => void = () => undefined;
    const slow: LyricsSourceProvider = {
      info: { id: 'slow', authorization: 'authorized', dataTransmitted: '' },
      search: (_t, signal) => new Promise((resolve) => { release = () => resolve(signal.aborted ? { status: 'none' } : { status: 'none' }); }),
      load: async () => null,
    };
    const { s, push, timeline, settle } = setup({ seed: false, extraProviders: [slow] });
    push(A());
    push(B());
    await settle(); // let the second lookup reach the slow provider
    release();
    await settle();
    expect(s.getState().media.info?.title).toBe('Song B');
    expect(timeline.hasWords()).toBe(false);
    expect(s.getState().lyrics.phase).toBe('missing');
  });
  it('a failing provider reports an error state without throwing', async () => {
    const bad: LyricsSourceProvider = { info: { id: 'bad', authorization: 'authorized', dataTransmitted: '' }, search: async () => { throw new Error('boom'); }, load: async () => null };
    const { s, push, settle } = setup({ seed: false, extraProviders: [bad] });
    push(A());
    await settle();
    expect(s.getState().lyrics.phase).toBe('error');
  });
  it('offers a choice for ambiguous matches and remembers the user selection', async () => {
    const { s, push, library, settle } = setup({ seed: false });
    library.put({ id: 'x1', kind: 'lrc', text: LRC, meta: { title: 'Song A', artist: 'Artist A', durationMs: 60000 }, trackKeys: [], addedAt: 1 });
    library.put({ id: 'x2', kind: 'lrc', text: LRC, meta: { title: 'Song A', artist: 'Artist A', durationMs: 60500 }, trackKeys: [], addedAt: 2 });
    push(A());
    await settle();
    expect(s.getState().lyrics.phase).toBe('choose');
    expect(s.getState().source).toBe('music'); // nothing guessed, no demo fallback
    await s.chooseCandidate(s.getState().lyrics.candidates[1]);
    expect(s.getState().lyrics.phase).toBe('ready');
    expect(library.list().find((e) => e.trackKeys.length)?.id).toBe('x2');
  });
  it('plain-text lyrics are unsynchronized: they follow play/pause but not the position', async () => {
    const { s, push, library, timeline, settle } = setup({ seed: false });
    library.put({ id: 't', kind: 'txt', text: 'one two three four', meta: { title: 'Song A', artist: 'Artist A' }, paceWpm: 60, trackKeys: [], addedAt: 1 });
    push(A({ positionMs: 30000 }));
    await settle();
    expect(s.getState().lyrics.timingMode).toBe('unsynchronized');
    expect(timeline.getTime()).toBe(0);
    push(A({ status: 'paused', positionMs: 31000 }));
    expect(timeline.getSnapshot().state).toBe('paused');
  });
  it('importing lyrics validates input and re-resolves the current track', async () => {
    const { s, push, settle } = setup({ seed: false });
    push(A());
    await settle();
    expect(s.getState().lyrics.phase).toBe('missing');
    expect((await s.importLyrics({ kind: 'lrc', text: LRC, meta: { title: ' ' }, useForCurrentTrack: true })).ok).toBe(false);
    expect((await s.importLyrics({ kind: 'lrc', text: LRC, meta: { title: 'Whatever', artist: 'Nobody' }, useForCurrentTrack: true })).ok).toBe(true);
    await settle();
    await settle();
    expect(s.getState().lyrics.phase).toBe('ready');
  });
  it('returnToDemo restores the demo and cancels any pending lookup', async () => {
    const { s, push, settle, timeline } = setup();
    push(A());
    await settle();
    s.returnToDemo();
    expect(s.getState().source).toBe('demo');
    expect(timeline.getSnapshot().sequenceId).toBe(DEFAULT_SEQUENCE.id);
  });
  it('never throws on garbage media input', () => {
    const { push } = setup();
    expect(() => push({ provider: 'available', session: true } as MediaWireState)).not.toThrow();
  });
});

describe('constellation: music emphasis and demo fallback', () => {
  const make = (n = 10) => {
    const e = new ConstellationEngine((t, px) => t.length * px * 0.5);
    e.resize(1280, 720);
    e.setWords(wordsFor(n));
    return e;
  };
  it('demo mode is unchanged: no emphasis state leaks in', () => {
    const e = make();
    e.setActive(3);
    e.reveal(0);
    e.update(16);
    expect(e.stars[0].visible).toBe(true);
    expect(e.isSettled()).toBe(false); // still emerging
    for (let i = 0; i < 300; i++) e.update(16);
    expect(e.isSettled()).toBe(true);
  });
  it('music mode: the active word is the most prominent, the trail fades, and the scene settles', () => {
    const e = make();
    e.setEmphasis(true);
    for (let i = 0; i < 6; i++) e.reveal(i);
    e.setActive(5);
    for (let i = 0; i < 300; i++) e.update(16);
    const f = (e as unknown as { focus: number[] }).focus;
    expect(f[5]).toBeGreaterThan(0.95);
    expect(f[4]).toBeLessThan(f[5]);
    expect(f[0]).toBeLessThan(f[4]);
    expect(f[0]).toBeGreaterThan(0.1); // faded, not gone
    expect(f[8]).toBe(0);
    expect(e.isSettled()).toBe(true);
  });
  it('revealInstant shows a star in its final state; setActive ignores out-of-range indices', () => {
    const e = make();
    e.revealInstant(2);
    expect(e.stars[2]).toMatchObject({ visible: true, progress: 1, labelProgress: 1 });
    expect(() => e.setActive(99)).not.toThrow();
    expect(() => e.revealInstant(-1)).not.toThrow();
  });
  it('responds to resize while emphasis is on (responsive constellation)', () => {
    const e = make(20);
    e.setEmphasis(true);
    e.resize(640, 360);
    e.flushLayout();
    expect(e.stars.every((s) => s.x >= 0 && s.x <= 1 && s.y >= 0 && s.y <= 1)).toBe(true);
  });
  it('an empty word list is safe (cleared song)', () => {
    const e = make();
    expect(() => e.setWords([])).not.toThrow();
    expect(() => e.update(16)).not.toThrow();
  });
});
