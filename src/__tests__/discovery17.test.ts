import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';
import { CachedProvider } from '../providers/lyrics/cachedProvider';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import { LyricsProviderError, NO_TEXT_CACHE } from '../providers/lyrics/types';
import type { CachePolicy, LyricsCandidate, LyricsSourceProvider, SearchOutcome } from '../providers/lyrics/types';
import { transition, statusMessage } from '../services/lyrics/discoveryState';
import type { DiscoveryEvent, DiscoveryState } from '../services/lyrics/discoveryState';
import { LyricsCache } from '../services/lyrics/lyricsCache';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { matchConfidence, matchTrack, scoreMatch, versionTags } from '../services/lyrics/trackMatcher';
import { MusicSession } from '../services/musicSession';
import { nowPlayingView } from '../services/nowPlayingView';
import { SettingsStore } from '../services/settings';
import type { LyricsDocument, LyricsMeta } from '../types/lyrics';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';

const LRC = '[00:00.00]alpha beta gamma\n[00:10.00]delta epsilon\n[00:20.00]zeta';
const TXT = 'alpha beta\ngamma delta';
const A = (o: Partial<MediaWireState> = {}): MediaWireState => ({ provider: 'available', session: true, title: 'Song A', artist: 'Artist A', status: 'playing', positionMs: 0, durationMs: 200000, ...o });
const B = (o: Partial<MediaWireState> = {}): MediaWireState => A({ title: 'Song B', artist: 'Artist B', ...o });
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
const strong = { score: 1, strong: true, reasons: ['exact' as const] };

/** Scriptable stand-in for an online provider (tests only; the shipped registry is empty). */
class FakeRemote implements LyricsSourceProvider {
  searches = 0;
  loads = 0;
  availabilityValue: 'ready' | 'not-configured' | 'disabled' | 'offline' = 'ready';
  searchImpl: (t: LyricsMeta, s: AbortSignal) => Promise<SearchOutcome> = async (t) => ({
    status: 'match',
    candidate: { id: 'r1', providerId: 'fake', meta: { title: t.title, artist: t.artist }, match: strong, pinned: false },
  });
  loadImpl: (c: LyricsCandidate) => Promise<LyricsDocument | null> = async (c) => ({ id: c.id, providerId: 'fake', kind: 'lrc', text: LRC, meta: c.meta });
  constructor(readonly info: LyricsSourceProvider['info'] = { id: 'fake', authorization: 'licensed', dataTransmitted: 'title, artist', remote: true, priority: 50, cachePolicy: NO_TEXT_CACHE }) {}
  availability() {
    return this.availabilityValue;
  }
  async search(t: LyricsMeta, s: AbortSignal): Promise<SearchOutcome> {
    this.searches++;
    return this.searchImpl(t, s);
  }
  async load(c: LyricsCandidate): Promise<LyricsDocument | null> {
    this.loads++;
    return this.loadImpl(c);
  }
}

interface Harness {
  s: MusicSession;
  push: (w: MediaWireState) => void;
  timeline: LyricsTimelineEngine;
  library: LyricsLibrary;
  remote: FakeRemote;
  settings: SettingsStore;
  timers: { handle: number; ms: number; fn: () => void }[];
}
function harness(opts: { remote?: FakeRemote; seedLocal?: boolean; resolverTimeoutMs?: number } = {}): Harness {
  let push: (s: MediaWireState) => void = () => undefined;
  const provider: MediaMetadataProvider = { id: 'fake', subscribe: (l) => { push = l; return () => undefined; } };
  const timeline = new LyricsTimelineEngine();
  const library = new LyricsLibrary(null);
  if (opts.seedLocal) library.put({ id: 'a', kind: 'lrc', text: LRC, meta: { title: 'Song A', artist: 'Artist A' }, trackKeys: [], addedAt: 1 });
  const remote = opts.remote ?? new FakeRemote();
  const settings = new SettingsStore(null);
  settings.update({ onboardingCompleted: true, autoDiscovery: true, englishOnly: false });
  const timers: Harness['timers'] = [];
  let h = 0;
  const resolver = new LyricsResolver([new LocalLibraryProvider(library), remote], { timeoutMs: opts.resolverTimeoutMs, isEnabled: (p) => !p.info.remote || settings.isProviderEnabled(p.info.id) });
  const s = new MusicSession({
    timeline, provider, resolver, library, settings,
    timers: { set: (fn, ms) => { const t = { handle: ++h, ms, fn }; timers.push(t); return t.handle; }, clear: (hd) => { const i = timers.findIndex((t) => t.handle === hd); if (i >= 0) timers.splice(i, 1); } },
    loadDemo: () => { timeline.load(DEFAULT_SEQUENCE); },
    now: () => 0,
  });
  s.start();
  return { s, push: (w) => push(w), timeline, library, remote, settings, timers };
}

// ---------------------------------------------------------------- state machine
describe('discovery state machine', () => {
  const ALL: DiscoveryState[] = ['IDLE', 'DETECTING_TRACK', 'SEARCHING_LYRICS', 'MATCH_REVIEW', 'LOADING_LYRICS', 'READY', 'NO_LYRICS', 'UNAVAILABLE', 'ERROR'];
  it('walks the happy path', () => {
    let s: DiscoveryState = 'IDLE';
    for (const [e, want] of [['TRACK_DETECTING', 'DETECTING_TRACK'], ['SEARCH_STARTED', 'SEARCHING_LYRICS'], ['MATCHES_FOUND', 'MATCH_REVIEW'], ['LOAD_STARTED', 'LOADING_LYRICS'], ['LYRICS_READY', 'READY']] as [DiscoveryEvent, DiscoveryState][]) {
      s = transition(s, e) as DiscoveryState;
      expect(s).toBe(want);
    }
  });
  it('rejects impossible jumps (no READY without a search, no review from READY)', () => {
    expect(transition('IDLE', 'LYRICS_READY')).toBeNull();
    expect(transition('READY', 'MATCHES_FOUND')).toBeNull();
    expect(transition('NO_LYRICS', 'LOAD_STARTED')).toBeNull();
    expect(transition('READY', 'NOT_FOUND')).toBeNull();
  });
  it('a new track or a reset is always possible', () => {
    for (const s of ALL) {
      expect(transition(s, 'SEARCH_STARTED')).toBe('SEARCHING_LYRICS');
      expect(transition(s, 'RESET')).toBe('IDLE');
      expect(transition(s, 'TRACK_DETECTING')).toBe('DETECTING_TRACK');
    }
  });
  it('has concise wording for every state', () => {
    expect(statusMessage('DETECTING_TRACK')).toBe('Detecting track…');
    expect(statusMessage('SEARCHING_LYRICS')).toBe('Fetching synchronized lyrics…');
    expect(statusMessage('READY')).toBe('English lyrics synchronized');
    expect(statusMessage('READY', { unsynchronized: true })).toMatch(/not timed/);
    expect(statusMessage('NO_LYRICS')).toBe('Lyrics unavailable');
    expect(statusMessage('MATCH_REVIEW')).toBe('Choose a matching version');
    expect(statusMessage('UNAVAILABLE', { failure: 'offline' })).toMatch(/Offline/);
    expect(statusMessage('UNAVAILABLE', { failure: 'rate-limited' })).toMatch(/busy/);
    expect(statusMessage('IDLE')).toBe('');
  });
});

// ---------------------------------------------------------------- matching
describe('track matching (1.7)', () => {
  const t: LyricsMeta = { title: 'Midnight City', artist: 'M83', durationMs: 243000 };
  it('exact match is strong / high confidence', () => {
    const m = scoreMatch(t, { title: 'Midnight City', artist: 'M83', durationMs: 244000 });
    expect(m.strong).toBe(true);
    expect(matchConfidence(m)).toBe('high');
  });
  it('featured artist and punctuation do not break a match', () => {
    const m = scoreMatch({ title: 'Song (feat. Guest)', artist: 'Main Artist feat. Guest' }, { title: 'Song', artist: 'Main Artist' });
    expect(m.strong).toBe(true);
  });
  it('explicit / clean / remaster are the same version', () => {
    expect(scoreMatch({ title: 'Song (Explicit)', artist: 'X' }, { title: 'Song (Clean)', artist: 'X' }).strong).toBe(true);
    expect(scoreMatch({ title: 'Song - 2011 Remaster', artist: 'X' }, { title: 'Song', artist: 'X' }).strong).toBe(true);
  });
  it('remix, live and acoustic versions are never auto-accepted for the studio song', () => {
    for (const v of ['Song (Remix)', 'Song - Live at Wembley', 'Song (Acoustic)', 'Song [Live]']) {
      const m = scoreMatch({ title: 'Song', artist: 'X' }, { title: v, artist: 'X' });
      expect(m.strong, v).toBe(false);
      expect(m.reasons).toContain('version-differs');
      expect(matchConfidence(m)).not.toBe('high');
    }
    expect(matchTrack({ title: 'Song', artist: 'X' }, [{ id: '1', meta: { title: 'Song (Live)', artist: 'X' } }]).status).toBe('choose');
  });
  it('a live recording matches a live candidate, and "Live and Let Die" is not a live version', () => {
    expect(scoreMatch({ title: 'Song (Live)', artist: 'X' }, { title: 'Song - Live', artist: 'X' }).strong).toBe(true);
    expect(versionTags('Live and Let Die')).toEqual([]);
    expect(versionTags('Song (Live)')).toEqual(['live']);
    expect(versionTags('Song - Remix')).toEqual(['remix']);
  });
  it('different artist with the same title is never matched', () => {
    expect(scoreMatch(t, { title: 'Midnight City', artist: 'Someone Else' }).score).toBe(0);
    expect(matchTrack(t, [{ id: 'x', meta: { title: 'Midnight City', artist: 'Someone Else' } }]).status).toBe('none');
  });
  it('a large duration mismatch prevents auto-accept', () => {
    const m = scoreMatch(t, { title: 'Midnight City', artist: 'M83', durationMs: 400000 });
    expect(m.strong).toBe(false);
    expect(m.reasons).toContain('duration-mismatch');
  });
  it('duplicate titles by one artist are ambiguous: the user chooses', () => {
    const out = matchTrack({ title: 'Home', artist: 'X' }, [{ id: '1', meta: { title: 'Home', artist: 'X' } }, { id: '2', meta: { title: 'Home', artist: 'X' } }]);
    expect(out.status).toBe('choose');
  });
  it('similar but different titles are not exact matches', () => {
    expect(matchTrack({ title: 'Home', artist: 'X' }, [{ id: '1', meta: { title: 'Homeward Bound', artist: 'X' } }]).status).toBe('none');
  });
  it('title-only (no artist known) is medium/low, never high', () => {
    const m = scoreMatch({ title: 'Home' }, { title: 'Home', artist: 'X' });
    expect(m.strong).toBe(false);
    expect(matchConfidence(m)).not.toBe('high');
  });
});

// ---------------------------------------------------------------- resolver / discovery
describe('resolver and provider failures', () => {
  const meta: LyricsMeta = { title: 'Song A', artist: 'Artist A' };
  const run = (p: FakeRemote, timeoutMs = 50) => new LyricsResolver([p], { timeoutMs }).resolve(meta);
  it('successful search loads lyrics', async () => {
    expect((await run(new FakeRemote())).status).toBe('ready');
  });
  it('no lyrics found is "missing", not an error', async () => {
    const p = new FakeRemote();
    p.searchImpl = async () => ({ status: 'none' });
    expect((await run(p)).status).toBe('missing');
  });
  it('provider unavailable / rate limited / unauthorized are distinct', async () => {
    for (const code of ['unavailable', 'rate-limited', 'unauthorized'] as const) {
      const p = new FakeRemote();
      p.searchImpl = async () => { throw new LyricsProviderError(code, undefined, code === 'rate-limited' ? 5000 : undefined); };
      const r = await run(p);
      expect(r).toMatchObject({ status: 'unavailable', failure: { code } });
      if (code === 'rate-limited') expect(r).toMatchObject({ failure: { retryAfterMs: 5000 } });
    }
  });
  it('a provider that never answers times out', async () => {
    const p = new FakeRemote();
    p.searchImpl = () => new Promise(() => undefined);
    expect(await run(p, 20)).toMatchObject({ status: 'unavailable', failure: { code: 'timeout' } });
  });
  it('a provider that rejects on abort cannot mask the timeout', async () => {
    const p = new FakeRemote();
    p.searchImpl = (_t, s) => new Promise((_, rej) => s.addEventListener('abort', () => rej(new Error('aborted'))));
    expect(await run(p, 20)).toMatchObject({ status: 'unavailable', failure: { code: 'timeout' } });
  });
  it('offline availability is reported as unavailable (not as "no lyrics")', async () => {
    const p = new FakeRemote();
    p.availabilityValue = 'offline';
    expect(await run(p)).toMatchObject({ status: 'unavailable', failure: { code: 'offline' } });
    expect(p.searches).toBe(0);
  });
  it('an unconfigured or disabled provider is skipped silently and reported as not-configured (3.2.0), not as missing', async () => {
    for (const a of ['not-configured', 'disabled'] as const) {
      const p = new FakeRemote();
      p.availabilityValue = a;
      // 3.2.0: nobody online was asked, so this is "not configured / off" - never "no lyrics exist".
      expect(await run(p)).toEqual({ status: 'not-configured', reason: a === 'disabled' ? 'disabled' : 'not-configured' });
      expect(p.searches).toBe(0);
    }
  });
  it('another provider can still succeed after one fails (priority order)', async () => {
    const bad = new FakeRemote({ id: 'bad', authorization: 'licensed', dataTransmitted: '', remote: true, priority: 10 });
    bad.searchImpl = async () => { throw new LyricsProviderError('unavailable'); };
    const good = new FakeRemote({ id: 'good', authorization: 'licensed', dataTransmitted: '', remote: true, priority: 20 });
    const r = await new LyricsResolver([good, bad]).resolve(meta);
    expect(r.status).toBe('ready');
    expect(bad.searches).toBe(1);
  });
  it('multiple matches => the user chooses; low-confidence "match" is never applied silently', async () => {
    const p = new FakeRemote();
    p.searchImpl = async (t) => ({
      status: 'match',
      candidate: { id: 'weak', providerId: 'fake', meta: { title: `${t.title} (Live)`, artist: t.artist }, match: scoreMatch(t, { title: `${t.title} (Live)`, artist: t.artist }), pinned: false },
    });
    const r = await run(p);
    expect(r.status).toBe('choose');
    expect(p.loads).toBe(0);
  });
  it('the match review list is capped and ordered by score', async () => {
    const p = new FakeRemote();
    p.searchImpl = async () => ({ status: 'choose', candidates: Array.from({ length: 9 }, (_, i) => ({ id: `c${i}`, providerId: 'fake', meta: { title: 'Song A' }, match: { score: i / 10, strong: false, reasons: [] }, pinned: false })) });
    const r = await run(p);
    expect(r.status === 'choose' && r.candidates.map((c) => c.match.score)).toEqual([0.8, 0.7, 0.6, 0.5, 0.4, 0.3]);
  });
  it('a newer resolve makes the older one stale', async () => {
    const p = new FakeRemote();
    let release: () => void = () => undefined;
    p.searchImpl = (t) => new Promise((res) => { release = () => res({ status: 'match', candidate: { id: 'r', providerId: 'fake', meta: t, match: strong, pinned: false } }); });
    const r = new LyricsResolver([p], { timeoutMs: 1000 });
    const first = r.resolve(meta);
    await settle();
    const second = r.resolve({ title: 'Other', artist: 'Z' });
    release();
    expect((await first).status).toBe('stale');
    release();
    expect((await second).status).not.toBe('stale');
  });
});

// ---------------------------------------------------------------- session
describe('music session discovery', () => {
  it('finds lyrics automatically through a provider and follows the player', async () => {
    const h = harness();
    h.push(A({ positionMs: 12000 }));
    await settle();
    expect(h.s.getState().lyrics).toMatchObject({ phase: 'ready', discovery: 'READY', timingMode: 'line-estimated' });
    expect(h.timeline.getTime()).toBeCloseTo(12, 0);
    expect(h.remote.searches).toBe(1);
  });
  it('no lyrics: NO_LYRICS state, demo kept', async () => {
    const h = harness();
    h.remote.searchImpl = async () => ({ status: 'none' });
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('NO_LYRICS');
    expect(h.s.getState().source).toBe('music');
  });
  it('goes through SEARCHING_LYRICS while a lookup runs', async () => {
    const h = harness();
    let release: () => void = () => undefined;
    h.remote.searchImpl = (t) => new Promise((res) => { release = () => res({ status: 'match', candidate: { id: 'r', providerId: 'fake', meta: t, match: strong, pinned: false } }); });
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('SEARCHING_LYRICS');
    expect(nowPlayingView(h.s.getState(), 0).lyrics).toBe('Fetching synchronized lyrics…');
    release();
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('READY');
  });
  it('a media session without a title is DETECTING_TRACK', async () => {
    const h = harness();
    h.push(A());
    await settle();
    h.push({ provider: 'available', session: true, app: 'x', status: 'playing' });
    await settle();
    expect(['IDLE', 'DETECTING_TRACK']).toContain(h.s.getState().lyrics.discovery);
  });
  it('multiple matches => MATCH_REVIEW; choosing one loads it and nothing was shown before', async () => {
    const h = harness();
    h.remote.searchImpl = async (t) => ({
      status: 'choose',
      candidates: [
        { id: 'v1', providerId: 'fake', meta: { title: t.title, artist: t.artist }, match: { score: 0.7, strong: false, reasons: [] }, pinned: false },
        { id: 'v2', providerId: 'fake', meta: { title: `${t.title} (Live)`, artist: t.artist }, match: { score: 0.6, strong: false, reasons: [] }, pinned: false },
      ],
    });
    h.push(A());
    await settle();
    const st = h.s.getState();
    expect(st.lyrics).toMatchObject({ phase: 'choose', discovery: 'MATCH_REVIEW' });
    expect(st.source).toBe('music');
    expect(h.remote.loads).toBe(0);
    await h.s.chooseCandidate(st.lyrics.candidates[1]);
    expect(h.s.getState().lyrics.discovery).toBe('READY');
    expect(h.remote.loads).toBe(1);
  });
  it('provider unavailable => UNAVAILABLE, then recovers automatically via the retry timer', async () => {
    const h = harness();
    let fail = true;
    const ok = h.remote.searchImpl;
    h.remote.searchImpl = async (t, s) => { if (fail) throw new LyricsProviderError('unavailable'); return ok(t, s); };
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics).toMatchObject({ discovery: 'UNAVAILABLE', phase: 'unavailable' });
    expect(nowPlayingView(h.s.getState(), 0).lyrics).toMatch(/will retry/);
    expect(h.timers).toHaveLength(1);
    fail = false;
    h.timers[0].fn(); // the retry timer fires
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('READY');
    expect(h.remote.searches).toBe(2);
  });
  it('rate limiting honours Retry-After, and retries are bounded', async () => {
    const h = harness();
    h.remote.searchImpl = async () => { throw new LyricsProviderError('rate-limited', undefined, 7000); };
    h.push(A());
    await settle();
    expect(h.timers[0].ms).toBe(7000);
    expect(h.s.getState().lyrics.failure).toBe('rate-limited');
    for (let i = 0; i < 10; i++) {
      const t = h.timers.shift();
      if (!t) break;
      t.fn();
      await settle();
    }
    expect(h.remote.searches).toBeLessThanOrEqual(6); // first try + at most 5 retries
  });
  it('coming back online retries an unavailable lookup immediately', async () => {
    const h = harness();
    let fail = true;
    const ok = h.remote.searchImpl;
    h.remote.searchImpl = async (t, s) => { if (fail) throw new LyricsProviderError('offline'); return ok(t, s); };
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics.failure).toBe('offline');
    fail = false;
    h.s.retryIfUnavailable();
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('READY');
    expect(h.timers).toHaveLength(0);
  });
  it('does not start duplicate searches for the same track', async () => {
    const h = harness();
    let release: () => void = () => undefined;
    h.remote.searchImpl = (t) => new Promise((res) => { release = () => res({ status: 'match', candidate: { id: 'r', providerId: 'fake', meta: t, match: strong, pinned: false } }); });
    h.push(A());
    await settle();
    h.s.refresh();
    h.s.refresh();
    h.push(A({ positionMs: 1000 })); // position updates are not new tracks
    await settle();
    release();
    await settle();
    expect(h.remote.searches).toBe(1);
  });
  it('a stale result for the previous song is never applied', async () => {
    const h = harness();
    let releaseA: () => void = () => undefined;
    h.remote.searchImpl = (t) => t.title === 'Song A'
      ? new Promise((res) => { releaseA = () => res({ status: 'match', candidate: { id: 'ra', providerId: 'fake', meta: t, match: strong, pinned: false } }); })
      : Promise.resolve({ status: 'none' });
    h.push(A());
    await settle();
    h.push(B());
    await settle();
    releaseA();
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('NO_LYRICS');
    expect(h.s.getState().source).toBe('music');
  });
  it('a track change clears the previous lyrics immediately and shows no old words', async () => {
    const h = harness();
    h.push(A());
    await settle();
    expect(h.s.getState().source).toBe('music');
    let release: () => void = () => undefined;
    h.remote.searchImpl = () => new Promise((res) => { release = () => res({ status: 'none' }); });
    h.push(B());
    expect(h.timeline.hasWords()).toBe(false); // cleared synchronously
    expect(h.s.getState().lyrics.discovery).toBe('SEARCHING_LYRICS');
    await settle();
    release();
    await settle();
    expect(h.s.getState().source).toBe('music');
  });
  it('turning automatic discovery off removes online lyrics and keeps the local library', async () => {
    const h = harness({ seedLocal: true });
    h.push(B()); // only online has it
    await settle();
    expect(h.s.getState().source).toBe('music');
    h.settings.update({ autoDiscovery: false });
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('NOT_CONFIGURED'); // 3.2.0: online lookup is off, not "no lyrics"
    expect(h.s.getState().lyrics.notConfiguredReason).toBe('disabled');
    h.push(A()); // local library has Song A
    await settle();
    expect(h.s.getState().lyrics.phase).toBe('ready');
    expect(h.remote.searches).toBe(1); // no further online search once switched off
  });
  it('an online provider switched off by the user is never queried', async () => {
    const h = harness();
    h.settings.update({ disabledProviders: ['fake'] });
    h.push(A());
    await settle();
    expect(h.remote.searches).toBe(0);
    expect(h.s.getState().lyrics.discovery).toBe('NOT_CONFIGURED');
  });
  it('pause/resume freezes and resumes against the latest position', async () => {
    const h = harness();
    h.push(A({ positionMs: 5000 }));
    await settle();
    h.push(A({ status: 'paused', positionMs: 5000 }));
    expect(h.timeline.getSnapshot().state).toBe('paused');
    h.push(A({ status: 'playing', positionMs: 9000 }));
    expect(h.timeline.getSnapshot().state).toBe('playing');
    expect(h.timeline.getTime()).toBeCloseTo(9, 0);
  });
  it('plain-text lyrics are ready but explicitly unsynchronized', async () => {
    const h = harness();
    h.remote.loadImpl = async (c) => ({ id: c.id, providerId: 'fake', kind: 'txt', text: TXT, meta: c.meta });
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics).toMatchObject({ phase: 'ready', timingMode: 'unsynchronized' });
    expect(nowPlayingView(h.s.getState(), 0).lyrics).toMatch(/not timed/);
  });
  it('line-timestamped lyrics are labelled estimated, never "precise"', async () => {
    const h = harness();
    h.push(A());
    await settle();
    const text = nowPlayingView(h.s.getState(), 0).lyrics;
    expect(text).toMatch(/estimated/);
    expect(text).not.toMatch(/precise|karaoke/i);
  });
  it('enhanced LRC is reported as word-exact', async () => {
    const h = harness();
    h.remote.loadImpl = async (c) => ({ id: c.id, providerId: 'fake', kind: 'lrc', text: '[00:00.00]<00:00.00>alpha <00:00.50>beta <00:01.00>gamma', meta: c.meta });
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics.timingMode).toBe('word-exact');
  });
});

// ---------------------------------------------------------------- local library
describe('local lyrics library (1.7)', () => {
  const imp = (h: Harness, text: string) => h.s.importLyrics({ kind: 'lrc', text, meta: { title: 'Song A', artist: 'Artist A' }, useForCurrentTrack: true });
  it('re-importing a song replaces the entry instead of duplicating it', async () => {
    const h = harness();
    h.remote.searchImpl = async () => ({ status: 'none' });
    h.push(A());
    await settle();
    await imp(h, LRC);
    await imp(h, '[00:00.00]new words here');
    await settle();
    expect(h.library.list()).toHaveLength(1);
    expect(h.library.list()[0].text).toContain('new words');
  });
  it('manual import works when automatic discovery finds nothing, and is reused later', async () => {
    const h = harness();
    h.remote.searchImpl = async () => ({ status: 'none' });
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('NO_LYRICS');
    expect((await imp(h, LRC)).ok).toBe(true);
    await settle();
    expect(h.s.getState().lyrics.discovery).toBe('READY');
    h.push(B());
    await settle();
    h.push(A());
    await settle();
    expect(h.s.getState().lyrics.phase).toBe('ready');
    expect(h.remote.searches).toBe(2); // Song A the 2nd time came from the local library first (priority)
  });
  it('deleting an entry removes it', () => {
    const lib = new LyricsLibrary(null);
    lib.put({ id: 'x', kind: 'lrc', text: LRC, meta: { title: 'T' }, trackKeys: [], addedAt: 1 });
    lib.remove('x');
    expect(lib.list()).toHaveLength(0);
  });
  it('persists across a restart (same storage, new instance)', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    new LyricsLibrary(st).put({ id: 'x', kind: 'txt', text: TXT, meta: { title: 'T' }, trackKeys: [], addedAt: 1 });
    expect(new LyricsLibrary(st).list()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------- cache
describe('provider-aware lyrics cache', () => {
  const mem = () => { const m = new Map<string, string>(); return { m, st: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } }; };
  const TTL: CachePolicy = { metadataTtlMs: 1000, textTtlMs: 5000, persist: true };
  const SESSION: CachePolicy = { metadataTtlMs: 1000, textTtlMs: 5000, persist: false };

  it('default policy never stores lyric text', () => {
    const c = new LyricsCache(null);
    expect(c.setText('p', 'id', 'secret words', NO_TEXT_CACHE)).toBe(false);
    expect(c.getText('p', 'id')).toBeUndefined();
  });
  it('valid entries are served; expired entries are not', () => {
    let t = 0;
    const c = new LyricsCache(null, () => t);
    c.setText('p', 'id', 'words', SESSION);
    c.setMeta('p', 'k', { a: 1 }, SESSION);
    t = 999;
    expect(c.getText('p', 'id')).toBe('words');
    expect(c.getMeta('p', 'k')).toEqual({ a: 1 });
    t = 1000;
    expect(c.getMeta('p', 'k')).toBeUndefined(); // metadata TTL (1s) is separate from text TTL (5s)
    expect(c.getText('p', 'id')).toBe('words');
    t = 5000;
    expect(c.getText('p', 'id')).toBeUndefined();
  });
  it('text of a non-persistent provider never reaches storage', () => {
    const { m, st } = mem();
    const c = new LyricsCache(st);
    c.setText('p', 'id', 'LYRIC-TEXT', SESSION);
    expect([...m.values()].join('')).not.toContain('LYRIC-TEXT');
  });
  it('persistent text survives a restart until it expires, then is dropped', () => {
    const { st } = mem();
    let t = 0;
    new LyricsCache(st, () => t).setText('p', 'id', 'words', TTL);
    t = 4000;
    expect(new LyricsCache(st, () => t).getText('p', 'id')).toBe('words');
    t = 6000;
    expect(new LyricsCache(st, () => t).getText('p', 'id')).toBeUndefined();
  });
  it('clear() removes memory and disk copies', () => {
    const { m, st } = mem();
    const c = new LyricsCache(st);
    c.setText('p', 'id', 'LYRIC-TEXT', TTL);
    c.setMeta('p', 'k', 1, TTL);
    c.clear();
    expect(c.getText('p', 'id')).toBeUndefined();
    expect(c.getMeta('p', 'k')).toBeUndefined();
    expect([...m.values()].join('')).not.toContain('LYRIC-TEXT');
    expect(new LyricsCache(st).getText('p', 'id')).toBeUndefined();
  });
  it('survives corrupt storage', () => {
    const st = { getItem: () => '{not json', setItem: () => { throw new Error('full'); } };
    const c = new LyricsCache(st);
    expect(() => c.setText('p', 'i', 'x', TTL)).not.toThrow();
    expect(c.getText('p', 'i')).toBe('x');
  });

  describe('CachedProvider', () => {
    const meta: LyricsMeta = { title: 'Song A', artist: 'Artist A' };
    const sig = new AbortController().signal;
    it('avoids repeated API calls for the same track (metadata)', async () => {
      const remote = new FakeRemote();
      const p = new CachedProvider(remote, new LyricsCache(null), () => true);
      await p.search(meta, sig);
      await p.search(meta, sig);
      expect(remote.searches).toBe(1);
    });
    it('does not cache lyric text for a provider that forbids it', async () => {
      const remote = new FakeRemote();
      const p = new CachedProvider(remote, new LyricsCache(null), () => true);
      const out = await p.search(meta, sig);
      const cand = (out as Extract<SearchOutcome, { status: 'match' }>).candidate;
      await p.load(cand, sig);
      await p.load(cand, sig);
      expect(remote.loads).toBe(2);
    });
    it('caches text for a provider whose terms allow it, and serves it offline', async () => {
      const remote = new FakeRemote({ id: 'fake', authorization: 'licensed', dataTransmitted: '', remote: true, cachePolicy: SESSION });
      let online = true;
      const p = new CachedProvider(remote, new LyricsCache(null), () => online);
      const cand = ((await p.search(meta, sig)) as Extract<SearchOutcome, { status: 'match' }>).candidate;
      await p.load(cand, sig);
      online = false;
      expect((await p.load(cand, sig))?.text).toBe(LRC);
      expect(remote.loads).toBe(1);
    });
    it('offline with nothing cached is reported as offline, not as "no lyrics"', async () => {
      const p = new CachedProvider(new FakeRemote(), new LyricsCache(null), () => false);
      await expect(p.search(meta, sig)).rejects.toMatchObject({ code: 'offline' });
    });
    it('expired entries trigger a fresh request', async () => {
      let t = 0;
      const remote = new FakeRemote({ id: 'fake', authorization: 'licensed', dataTransmitted: '', remote: true, cachePolicy: { metadataTtlMs: 100, textTtlMs: 0, persist: false } });
      const p = new CachedProvider(remote, new LyricsCache(null, () => t), () => true);
      await p.search(meta, sig);
      t = 101;
      await p.search(meta, sig);
      expect(remote.searches).toBe(2);
    });
  });
});

// ---------------------------------------------------------------- settings + UI wording
describe('settings and status wording', () => {
  it('persists, tolerates corrupt storage and applies the master switch', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    const a = new SettingsStore(st);
    expect(a.isProviderEnabled('x')).toBe(false);
    a.update({ onboardingCompleted: true, autoDiscovery: true });
    expect(a.isProviderEnabled('x')).toBe(true);
    a.update({ disabledProviders: ['x'] });
    expect(new SettingsStore(st).isProviderEnabled('x')).toBe(false);
    a.update({ autoDiscovery: false });
    expect(new SettingsStore(st).isProviderEnabled('y')).toBe(false);
    m.set('nocturne.settings.v1', '{{{');
    expect(new SettingsStore(st).get().autoDiscovery).toBe(false);
  });
  it('shows the concise status for each discovery state', () => {
    const media = harness().s.getState().media;
    const view = (phase: 'loading' | 'choose' | 'missing' | 'unavailable' | 'error', discovery: DiscoveryState, failure?: 'offline') =>
      nowPlayingView({ source: 'demo', media: { ...media, presence: 'active', info: { title: 'T' } }, lyrics: { phase, discovery, failure, candidates: [] } }, 0).lyrics;
    expect(view('loading', 'SEARCHING_LYRICS')).toBe('Fetching synchronized lyrics…');
    expect(view('choose', 'MATCH_REVIEW')).toBe('Choose a matching version');
    expect(view('missing', 'NO_LYRICS')).toBe('Lyrics unavailable');
    expect(view('unavailable', 'UNAVAILABLE', 'offline')).toMatch(/Offline/);
    expect(view('error', 'ERROR')).toBe('Lyrics could not be loaded');
  });
});
