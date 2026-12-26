import { describe, expect, it } from 'vitest';
import { LyricsService } from '../../electron/lyrics/lyricsService';
import { parseCancelRequest, parseLoadRequest, parseSearchRequest, sanitizeLoadResponse, sanitizeSearchResponse } from '../../electron/lyrics/lyricsProtocol';
import { createRemoteProviders } from '../../electron/lyrics/providers';
import { createLrclibProvider } from '../../electron/lyrics/providers/lrclibProvider';
import { createMusixmatchProvider } from '../../electron/lyrics/providers/musixmatchProvider';
import type { FetchLike } from '../../electron/lyrics/providers/http';
import { MAX_CONFIG_BYTES, mergeProviderEnv, parseProviderConfigFile, readProviderConfigFile } from '../../electron/lyrics/providers/providerConfigFile';
import { RemoteProviderError } from '../../electron/lyrics/remoteProvider';
import type { RemoteLyricsProvider, SafeQuery } from '../../electron/lyrics/remoteProvider';
import { ConstellationEngine } from '../engine/constellationEngine';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import type { TimelineEvent } from '../types/lyrics';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';
import { CachedProvider } from '../providers/lyrics/cachedProvider';
import { IpcRemoteProvider } from '../providers/lyrics/ipcRemoteProvider';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import { statusMessage } from '../services/lyrics/discoveryState';
import { LyricsCache } from '../services/lyrics/lyricsCache';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { matchTrack, scoreMatch, versionTags } from '../services/lyrics/trackMatcher';
import { MusicSession } from '../services/musicSession';
import { nowPlayingView } from '../services/nowPlayingView';
import { SettingsStore } from '../services/settings';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';

/**
 * NOCTURNE 3.2.0: automatic lyrics retrieval, tested end to end with the REAL chain
 *   MusicSession -> LyricsResolver -> CachedProvider -> IpcRemoteProvider -> (validated IPC bridge) -> LyricsService
 *   -> main-process provider -> LRC/TXT parser -> timeline -> constellation.
 * The ONLY fakes are the main-process provider (and, in the gate tests, the HTTP transport). No live provider is
 * contacted anywhere in this file: it proves the architecture, not that LRCLIB/Musixmatch are authorized or reachable.
 */

const LRC_A = '[00:00.00]alpha beta gamma\n[00:10.00]delta epsilon\n[00:20.00]zeta';
const LRC_B = '[00:00.00]bravo charlie\n[00:10.00]delta echo';
const ENHANCED = '[00:10.00]<00:10.00>silver <00:10.50>lights <00:11.00>fall\n[00:13.00]<00:13.00>over <00:13.40>water';
const TXT = 'alpha beta gamma\ndelta epsilon';

const A = (o: Partial<MediaWireState> = {}): MediaWireState => ({ provider: 'available', session: true, title: 'Song A', artist: 'Artist A', album: 'Album A', status: 'playing', positionMs: 0, durationMs: 200000, ...o });
const B = (o: Partial<MediaWireState> = {}): MediaWireState => A({ title: 'Song B', artist: 'Artist B', album: 'Album B', ...o });
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

interface Entry {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  durationMs?: number;
  kind?: 'lrc' | 'txt';
  text?: string;
}

/** Scriptable main-process provider. Records every query, every load and whether its search was aborted. */
class FakeMain implements RemoteLyricsProvider {
  readonly authorization = 'licensed' as const;
  readonly dataTransmitted = 'title, artist, album, duration';
  readonly synced = true;
  readonly wordTimestamps = false;
  queries: SafeQuery[] = [];
  loads: string[] = [];
  searchAborted: boolean[] = [];
  configured = true;
  searchImpl: (q: SafeQuery, s: AbortSignal) => Promise<Entry[]>;
  constructor(
    readonly id = 'fake',
    readonly priority = 10,
    readonly entries: Entry[] = [],
    readonly cachePolicy = { metadataTtlMs: 600_000, textTtlMs: 0, persist: false },
  ) {
    this.searchImpl = async (q) => this.entries.filter((e) => e.title.toLowerCase().startsWith(q.title.toLowerCase().slice(0, 6)));
  }
  readonly displayName = 'Fake provider';
  isConfigured(): boolean {
    return this.configured;
  }
  async search(q: SafeQuery, signal: AbortSignal) {
    this.queries.push(q);
    const list = await this.searchImpl(q, signal);
    this.searchAborted.push(signal.aborted);
    return list.map((e) => ({ providerId: this.id, id: e.id, title: e.title, artist: e.artist, album: e.album, durationMs: e.durationMs, synced: e.kind !== 'txt' }));
  }
  async load(id: string) {
    this.loads.push(id);
    const e = this.entries.find((x) => x.id === id);
    return e ? { kind: e.kind ?? ('lrc' as const), text: e.text ?? LRC_A } : null;
  }
}

const SONG_A: Entry = { id: 'a1', title: 'Song A', artist: 'Artist A', album: 'Album A', durationMs: 200000, text: LRC_A };
const SONG_B: Entry = { id: 'b1', title: 'Song B', artist: 'Artist B', album: 'Album B', durationMs: 200000, text: LRC_B };

interface Rig {
  s: MusicSession;
  push: (w: MediaWireState) => void;
  timeline: LyricsTimelineEngine;
  library: LyricsLibrary;
  cache: LyricsCache;
  main: RemoteLyricsProvider[];
  service: LyricsService;
  cancels: string[];
  loadEvents: Array<{ id: string; words: string[] }>;
  timers: Array<{ handle: number; ms: number; fn: () => void }>;
  setOnline: (v: boolean) => void;
  settings: SettingsStore;
}

function rig(main: RemoteLyricsProvider[], opts: { seed?: boolean } = {}): Rig {
  let push: (s: MediaWireState) => void = () => undefined;
  const provider: MediaMetadataProvider = { id: 'fake', subscribe: (l) => { push = l; return () => undefined; } };
  const timeline = new LyricsTimelineEngine();
  const library = new LyricsLibrary(null);
  if (opts.seed) library.put({ id: 'local-a', kind: 'lrc', text: LRC_A, meta: { title: 'Song A', artist: 'Artist A' }, trackKeys: [], addedAt: 1 });
  const service = new LyricsService(main);
  const cancels: string[] = [];
  // The same validation the real preload/main handlers perform; the renderer never touches the service directly.
  const api = {
    getLyricsProviders: async () => service.listProviders(),
    searchLyrics: async (r: unknown) => sanitizeSearchResponse(await service.search(parseSearchRequest([r])!)),
    loadLyrics: async (r: unknown) => sanitizeLoadResponse(await service.load(parseLoadRequest([r])!)),
    cancelLyrics: (id: string) => {
      cancels.push(id);
      service.cancel(parseCancelRequest([{ requestId: id }])!.requestId);
    },
  };
  const settings = new SettingsStore(null);
  settings.update({ onboardingCompleted: true, autoDiscovery: true, englishOnly: false });
  const cache = new LyricsCache(null);
  let online = true;
  const remote = new IpcRemoteProvider(api as never, () => settings.get().disabledProviders);
  const resolver = new LyricsResolver([new LocalLibraryProvider(library), new CachedProvider(remote, cache, () => online)], { isEnabled: (p) => !p.info.remote || settings.get().autoDiscovery });
  const timers: Rig['timers'] = [];
  let h = 0;
  const s = new MusicSession({
    timeline, provider, resolver, library, settings,
    timers: { set: (fn, ms) => { timers.push({ handle: ++h, ms, fn }); return h; }, clear: (hd) => { const i = timers.findIndex((t) => t.handle === hd); if (i >= 0) timers.splice(i, 1); } },
    loadDemo: () => { timeline.load(DEFAULT_SEQUENCE); },
    now: () => 0,
  });
  const loadEvents: Rig['loadEvents'] = [];
  timeline.subscribe((e: TimelineEvent) => {
    if (e.type === 'load') loadEvents.push({ id: e.sequenceId, words: e.words.map((w) => w.text) });
  });
  s.start();
  return { s, push: (w) => push(w), timeline, library, cache, main, service, cancels, loadEvents, timers, setOnline: (v) => { online = v; }, settings };
}

describe('3.2.0 automatic retrieval after track detection', () => {
  it('detects the track, searches the provider and shows synced lyrics with no import step', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push(A({ positionMs: 12000 }));
    await settle();
    expect(r.s.getState().source).toBe('music');
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'ready', discovery: 'READY', timingMode: 'line-estimated' });
    expect(r.timeline.getSnapshot().state).toBe('playing');
    expect(r.timeline.getTime()).toBeCloseTo(12, 0);
    expect(r.library.list()).toHaveLength(0); // nothing was imported by hand
    expect(p.loads).toEqual(['a1']);
  });

  it('sends the provider only title, artist, album and duration', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push(A());
    await settle();
    expect(p.queries).toHaveLength(1);
    expect(Object.keys(p.queries[0]).sort()).toEqual(['album', 'artist', 'durationMs', 'title']);
  });

  it('does not search again for an unchanged track (position/status updates only)', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push(A());
    await settle();
    r.push(A({ positionMs: 5000 }));
    r.push(A({ status: 'paused', positionMs: 5000 }));
    r.push(A({ status: 'playing', positionMs: 5200 }));
    await settle();
    expect(p.queries).toHaveLength(1);
  });

  it('checks the local library before any network lookup', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p], { seed: true });
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(p.queries).toHaveLength(0);
    expect(p.loads).toHaveLength(0);
  });

  it('survives missing metadata without crashing and without searching', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push({ provider: 'available', session: true, status: 'playing', positionMs: 0 } as MediaWireState);
    await settle();
    expect(p.queries).toHaveLength(0);
    expect(r.s.getState().lyrics.phase).toBe('idle');
  });
});

describe('3.2.0 track changes, cancellation and stale lyrics', () => {
  it('a slow lookup for song A can never show on song B, and its IPC request is cancelled', async () => {
    const a = new FakeMain('fake', 10, [SONG_A, SONG_B]);
    let releaseA: () => void = () => undefined;
    a.searchImpl = (q, signal) =>
      q.title === 'Song A'
        ? new Promise((resolve) => {
            releaseA = () => resolve([SONG_A]);
            signal.addEventListener('abort', () => undefined);
          })
        : Promise.resolve([SONG_B]);
    const r = rig([a]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.discovery).toBe('SEARCHING_LYRICS');
    r.push(B());
    await settle();
    expect(r.cancels.length).toBeGreaterThan(0); // the renderer told the main process to drop A's request
    releaseA(); // A answers late
    await settle();
    await settle();
    const st = r.s.getState();
    expect(st.lyrics.phase).toBe('ready');
    expect(a.loads).toEqual(['b1']); // A's lyrics were never even fetched
    const lastWords = r.loadEvents.filter((e) => e.words.length > 0).at(-1)!.words;
    expect(lastWords).toContain('bravo');
    expect(lastWords).not.toContain('alpha');
  });

  it('a track change clears the previous lyrics immediately, before the new lookup finishes', async () => {
    const p = new FakeMain('fake', 10, [SONG_A, SONG_B]);
    const r = rig([p]);
    r.push(A());
    await settle();
    expect(r.timeline.hasWords()).toBe(true);
    let release: () => void = () => undefined;
    p.searchImpl = () => new Promise((resolve) => { release = () => resolve([SONG_B]); });
    r.push(B());
    expect(r.timeline.hasWords()).toBe(false); // synchronous: nothing of song A remains
    expect(r.loadEvents.at(-1)).toEqual({ id: '', words: [] });
    await settle(); // the new search has now reached the provider
    release();
    await settle();
    await settle();
    expect(r.timeline.hasWords()).toBe(true);
  });

  it('a song without lyrics leaves no lyrics of the previous song behind', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push(A());
    await settle();
    r.push(B()); // provider has nothing for B
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'missing', discovery: 'NO_LYRICS' });
    expect(r.s.getState().source).toBe('music');
    expect(r.loadEvents.some((e) => e.words.includes('alpha') && e === r.loadEvents.at(-1))).toBe(false);
    expect(r.loadEvents.at(-1)!.words).not.toContain('alpha');
  });

  it('losing the song identity (session without metadata) removes the old lyrics', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push(A());
    await settle();
    r.push({ provider: 'available', session: true, status: 'playing', positionMs: 0 } as MediaWireState);
    await settle();
    expect(r.loadEvents.at(-1)!.words).not.toContain('alpha');
    expect(r.s.getState().lyrics.phase).toBe('idle');
  });

  it('after A -> B -> A the third lookup reuses the cached search but never a stored lyric text', async () => {
    const p = new FakeMain('fake', 10, [SONG_A, SONG_B]);
    const r = rig([p]);
    r.push(A());
    await settle();
    r.push(B());
    await settle();
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(p.queries.map((q) => q.title)).toEqual(['Song A', 'Song B']); // second A search came from the metadata cache
    expect(p.loads).toEqual(['a1', 'b1', 'a1']); // text is fetched again: policy textTtlMs = 0
    expect(r.cache.stats().text).toBe(0);
  });
});

describe('3.2.0 provider gates, fallback, failures', () => {
  it('with no authorized provider the state is "not configured", never "no lyrics", and the demo is not offered as the song', async () => {
    const r = rig([]);
    r.push(A());
    await settle();
    const st = r.s.getState();
    expect(st.lyrics).toMatchObject({ phase: 'not-configured', discovery: 'NOT_CONFIGURED', notConfiguredReason: 'not-configured' });
    const view = nowPlayingView(st, 0);
    expect(view.lyrics).toMatch(/provider setup required/i);
    expect(view.lyrics).not.toMatch(/No lyrics available/);
    expect(view.headline).toBe('Song A');
  });

  it('a provider that is configured but switched off by the user is reported as off, and nothing is sent', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.settings.update({ autoDiscovery: false });
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'not-configured', notConfiguredReason: 'disabled' });
    expect(p.queries).toHaveLength(0);
    expect(statusMessage('NOT_CONFIGURED', { notConfiguredReason: 'disabled' })).toMatch(/off/i);
  });

  it('falls back to the next provider when the first is unavailable or empty', async () => {
    const first = new FakeMain('first', 10, []);
    first.searchImpl = async () => { throw new RemoteProviderError('unavailable'); };
    const second = new FakeMain('second', 20, [SONG_A]);
    const r = rig([first, second]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(second.loads).toEqual(['a1']);

    const empty = new FakeMain('empty', 10, []);
    const third = new FakeMain('third', 20, [SONG_B]);
    const r2 = rig([empty, third]);
    r2.push(B());
    await settle();
    expect(r2.s.getState().lyrics.phase).toBe('ready');
    expect(empty.queries).toHaveLength(1);
  });

  it('a provider that times out is cut off and the next one is tried; the app stays responsive', async () => {
    const hang = new FakeMain('hang', 10, []);
    hang.searchImpl = (_q, signal) => new Promise((_res, rej) => signal.addEventListener('abort', () => rej(new Error('aborted'))));
    const ok = new FakeMain('ok', 20, [SONG_A]);
    const service = new LyricsService([hang, ok], { timeoutMs: 20 });
    const res = await service.search({ requestId: 't1', title: 'Song A', artist: 'Artist A' });
    expect(res.status).toBe('results');
    expect(hang.queries).toHaveLength(1);
  });

  it('rate-limit failures are retried a bounded number of times, never forever', async () => {
    const p = new FakeMain('fake', 10, []);
    p.searchImpl = async () => { throw new RemoteProviderError('rate-limited', 1000); };
    const r = rig([p]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'unavailable', failure: 'rate-limited' });
    let fired = 0;
    for (let i = 0; i < 12 && r.timers.length > 0; i++) {
      const t = r.timers.shift()!;
      fired++;
      t.fn();
      await settle();
    }
    expect(fired).toBe(5);
    expect(r.timers).toHaveLength(0);
  });

  it('offline: reports it, makes no request, and recovers when connectivity returns', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.setOnline(false);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'unavailable', failure: 'offline' });
    expect(nowPlayingView(r.s.getState(), 0).lyrics).toMatch(/Offline/);
    expect(p.queries).toHaveLength(0);
    r.setOnline(true);
    r.s.retryIfUnavailable();
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
  });

  it('an empty/malformed provider reply is contained: no crash, no lyrics, no stale words', async () => {
    const p = new FakeMain('fake', 10, [{ ...SONG_A, text: '   ' }]);
    const r = rig([p]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).not.toBe('ready');
    expect(r.s.getState().source).toBe('music');
    expect(r.loadEvents.every((e) => !e.words.includes('alpha'))).toBe(true);
  });
});

describe('3.2.0 matching in the pipeline', () => {
  it('a missing song is reported as missing (the provider was asked and had nothing)', async () => {
    const r = rig([new FakeMain('fake', 10, [])]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'missing', discovery: 'NO_LYRICS' });
    expect(nowPlayingView(r.s.getState(), 0).lyrics).toBe('Lyrics unavailable');
  });

  it('a cover by another artist is never applied', async () => {
    const r = rig([new FakeMain('fake', 10, [{ ...SONG_A, id: 'c1', artist: 'Somebody Else', text: LRC_B }])]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('missing');
    expect(r.s.getState().source).toBe('music');
  });

  it('a remix of the same title is not applied silently: the user is asked', async () => {
    const r = rig([new FakeMain('fake', 10, [{ ...SONG_A, id: 'r1', title: 'Song A (Club Remix)', text: LRC_B }])]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).not.toBe('ready');
    expect(r.s.getState().source).toBe('music');
  });

  it('an ambiguous result asks the user, and the choice is then loaded', async () => {
    const dup1: Entry = { ...SONG_A, id: 'd1', durationMs: 200500, text: LRC_A };
    const dup2: Entry = { ...SONG_A, id: 'd2', durationMs: 199800, text: LRC_B };
    const p = new FakeMain('fake', 10, [dup1, dup2]);
    const r = rig([p]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'choose', discovery: 'MATCH_REVIEW' });
    expect(r.s.getState().source).toBe('music');
    expect(p.loads).toHaveLength(0); // nothing guessed
    await r.s.chooseCandidate(r.s.getState().lyrics.candidates[0]);
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(p.loads).toHaveLength(1);
  });

  it('a match with no known artist is offered, not applied', async () => {
    const r = rig([new FakeMain('fake', 10, [{ ...SONG_A, artist: undefined }])]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('choose');
  });

  it('duplicate titles by different artists resolve to the right artist', async () => {
    const other: Entry = { id: 'x1', title: 'Song A', artist: 'Another Band', durationMs: 200000, text: LRC_B };
    const p = new FakeMain('fake', 10, [other, SONG_A]);
    const r = rig([p]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(p.loads).toEqual(['a1']);
  });
});

describe('3.2.0 matcher refinements', () => {
  const track = { title: 'Midnight City', artist: 'M83', album: "Hurry Up, We're Dreaming", durationMs: 243000 };
  const cand = (id: string, title: string, artist: string, durationMs?: number, album?: string) => ({ id, meta: { title, artist, durationMs, album } });

  it('treats cover / tribute titles as a different recording', () => {
    expect(versionTags('Midnight City (Cover)')).toEqual(['cover']);
    expect(versionTags('Midnight City - Tribute to M83')).toEqual(['cover']);
    expect(scoreMatch(track, { title: 'Midnight City (Cover)', artist: 'M83' }).strong).toBe(false);
  });
  it('remixes never auto-match the original', () => {
    expect(matchTrack(track, [cand('1', 'Midnight City (Eric Prydz Private Remix)', 'M83', 243000)]).status).not.toBe('match');
  });
  it('featured artists, remaster and explicit tags do not break a match', () => {
    const r = matchTrack(track, [cand('1', 'Midnight City - Remastered 2021 [Explicit]', 'M83 feat. Someone', 243500)]);
    expect(r.status).toBe('match');
    expect(matchTrack({ ...track, artist: 'M83, Someone' }, [cand('1', 'Midnight City', 'M83', 243000)]).status).toBe('match');
  });
  it('a candidate with a closer duration and album match is accepted over a near duplicate (clear lead)', () => {
    const r = matchTrack(track, [cand('1', 'Midnight City', 'M83', 249000), cand('2', 'Midnight City', 'M83', 243100, "Hurry Up, We're Dreaming")]);
    expect(r.status).toBe('match');
    if (r.status === 'match') expect(r.best.item.id).toBe('2');
  });
  it('identical near-duplicates stay ambiguous', () => {
    expect(matchTrack(track, [cand('1', 'Midnight City', 'M83', 243000), cand('2', 'Midnight City', 'M83', 243400)]).status).toBe('choose');
  });
  it('different artists with the same title never match', () => {
    expect(matchTrack(track, [cand('1', 'Midnight City', 'Not M83', 243000)]).status).toBe('none');
  });
  it('a live version of the same song is not auto-accepted for the studio track', () => {
    expect(matchTrack(track, [cand('1', 'Midnight City - Live', 'M83', 243000)]).status).not.toBe('match');
  });
});

describe('3.2.0 synchronization', () => {
  it('pause freezes, resume continues, seeking jumps the timeline in both directions', async () => {
    const r = rig([new FakeMain('fake', 10, [SONG_A])]);
    r.push(A({ positionMs: 2000 }));
    await settle();
    r.push(A({ status: 'paused', positionMs: 2000 }));
    expect(r.timeline.getSnapshot().state).toBe('paused');
    r.push(A({ status: 'playing', positionMs: 2000 }));
    expect(r.timeline.getSnapshot().state).toBe('playing');
    r.push(A({ status: 'playing', positionMs: 15000 })); // seek forward
    expect(r.timeline.getTime()).toBeCloseTo(15, 0);
    r.push(A({ status: 'playing', positionMs: 6000 })); // seek backward (not near the start, so it is a seek and not a replay)
    expect(r.timeline.getTime()).toBeCloseTo(6, 0);
  });

  it('replaying the same song (jump back to the start) restarts the lyrics and keeps them correct', async () => {
    const p = new FakeMain('fake', 10, [SONG_A]);
    const r = rig([p]);
    r.push(A({ positionMs: 15000 }));
    await settle();
    r.push(A({ positionMs: 500 })); // repeat
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(r.timeline.getTime()).toBeLessThan(2);
    expect(p.queries).toHaveLength(1); // re-resolved from the metadata cache, no second network search
  });

  it('plain text lyrics are labelled unsynchronized and follow only play/pause', async () => {
    const r = rig([new FakeMain('fake', 10, [{ ...SONG_A, kind: 'txt', text: TXT }])]);
    r.push(A({ positionMs: 90000 }));
    await settle();
    expect(r.s.getState().lyrics.timingMode).toBe('unsynchronized');
    expect(nowPlayingView(r.s.getState(), 0).lyrics).toMatch(/not timed to the song/i);
    expect(r.timeline.getSnapshot().state).toBe('playing');
    expect(r.timeline.getTime()).toBeLessThan(5); // the playback position is NOT used to fake timing
    r.push(A({ status: 'paused', positionMs: 90000 }));
    expect(r.timeline.getSnapshot().state).toBe('paused');
  });

  it('standard LRC is labelled estimated, enhanced LRC is labelled word-exact (no fabricated word timing)', async () => {
    const std = rig([new FakeMain('fake', 10, [SONG_A])]);
    std.push(A());
    await settle();
    expect(nowPlayingView(std.s.getState(), 0).lyrics).toMatch(/estimated/i);
    const enh = rig([new FakeMain('fake', 10, [{ ...SONG_A, text: ENHANCED }])]);
    enh.push(A());
    await settle();
    expect(enh.s.getState().lyrics.timingMode).toBe('word-exact');
    expect(nowPlayingView(enh.s.getState(), 0).lyrics).toMatch(/exact word timing/i);
  });
});

describe('3.2.0 constellation timeline integration', () => {
  it('lyrics from the pipeline drive the constellation: words appear, advance, and are removed on track change', async () => {
    const r = rig([new FakeMain('fake', 10, [SONG_A, SONG_B])]);
    const engine = new ConstellationEngine((t, px) => t.length * px * 0.5);
    engine.resize(1280, 720);
    engine.setEmphasis(true);
    let wordCount = 0;
    let words: string[] = [];
    let starts: number[] = [0];
    let current = 0;
    const enter = (sc: number): void => {
      current = sc;
      engine.setWords(words.slice(starts[sc] ?? 0, starts[sc + 1] ?? words.length));
    };
    const sceneOf = (i: number): number => {
      let k = 0;
      while (k + 1 < starts.length && starts[k + 1] <= i) k++;
      return k;
    };
    // Mirrors src/hooks/useLyricsTimeline.ts: load -> scene 0, seek -> instant reveal, reveal -> reveal + active word.
    r.timeline.subscribe((e) => {
      if (e.type === 'load') {
        words = e.words.map((w) => w.text);
        starts = e.groups;
        wordCount = words.length;
        enter(0);
      } else if (e.type === 'seek' && e.index >= 0) {
        const sc = sceneOf(e.index);
        enter(sc);
        for (let i = 0; i <= e.index - starts[sc]; i++) engine.revealInstant(i);
        engine.setActive(e.index - starts[sc]);
      } else if (e.type === 'reveal') {
        const sc = sceneOf(e.index);
        if (sc !== current) enter(sc);
        engine.reveal(e.index - starts[sc]);
        engine.setActive(e.index - starts[sc]);
      }
    });
    r.push(A({ positionMs: 0 }));
    await settle();
    expect(wordCount).toBe(6); // alpha beta gamma delta epsilon zeta
    r.timeline.update(16);
    for (let i = 0; i < 60; i++) engine.update(16);
    expect(engine.stars.length).toBeGreaterThan(0);
    expect(engine.stars.some((s) => s.visible)).toBe(true);
    r.push(B());
    expect(wordCount).toBe(0); // the old constellation is gone at once
    await settle();
    expect(wordCount).toBe(4); // bravo charlie delta echo
  });
});

describe('3.2.0 authorization gates stay closed', () => {
  const sig = (): AbortSignal => new AbortController().signal;
  const ok = (body: unknown): Response => new Response(JSON.stringify(body), { status: 200 });
  const noSleep = async (): Promise<void> => undefined;

  it('a stock build has every online provider dormant and sends nothing', async () => {
    let calls = 0;
    const fetchImpl: FetchLike = async () => { calls++; return ok([]); };
    const list = [createMusixmatchProvider({}, { fetchImpl, sleep: noSleep }), createLrclibProvider({ NOCTURNE_LRCLIB_ENABLED: '0' }, { fetchImpl, sleep: noSleep })];
    expect(list.every((p) => !p.isConfigured())).toBe(true);
    const svc = new LyricsService(list);
    expect(await svc.search({ requestId: 'g1', title: 'Song A' })).toEqual({ status: 'no-provider' });
    await expect(list[1].search({ title: 'x' }, sig())).rejects.toMatchObject({ code: 'unauthorized' });
    expect(calls).toBe(0);
  });

  it('the config file cannot enable a provider by itself being present: all three gates still apply', () => {
    const noRef = createMusixmatchProvider(mergeProviderEnv(parseProviderConfigFile('{"musixmatch":{"enabled":true}}'), {}));
    expect(noRef.dormantReason()).toBe('permission-required');
    const noKey = createMusixmatchProvider(mergeProviderEnv(parseProviderConfigFile('{"musixmatch":{"enabled":true,"authorizationRef":"agreement 2026-07"}}'), {}));
    expect(noKey.dormantReason()).toBe('credentials-required');
    const notEnabled = createMusixmatchProvider(mergeProviderEnv(parseProviderConfigFile('{"musixmatch":{"authorizationRef":"written OK 2026-07-01"}}'), {}));
    expect(notEnabled.dormantReason()).toBe('disabled');
    const full = createLrclibProvider(mergeProviderEnv(parseProviderConfigFile('{"lrclib":{"enabled":true,"authorizationRef":"written OK 2026-07-01"}}'), {}));
    expect(full.isConfigured()).toBe(true);
  });

  it('only the boolean true enables; "yes", 1 and "true" do not; unknown keys and providers are ignored', () => {
    for (const v of ['"yes"', '1', '"true"', '"1"']) expect(parseProviderConfigFile(`{"lrclib":{"enabled":${v},"authorizationRef":"long enough ref"}}`)).not.toHaveProperty('NOCTURNE_LRCLIB_ENABLED');
    expect(parseProviderConfigFile('{"evil":{"enabled":true},"lrclib":{"nope":1}}')).toEqual({});
    expect(parseProviderConfigFile('not json')).toEqual({});
    expect(parseProviderConfigFile('[]')).toEqual({});
  });

  it('real environment variables override the file; non-NOCTURNE variables are ignored', () => {
    const merged = mergeProviderEnv({ NOCTURNE_LRCLIB_ENABLED: '1', NOCTURNE_LRCLIB_AUTH_REF: 'from the file ref' }, { NOCTURNE_LRCLIB_AUTH_REF: 'from the environment', PATH: 'x' });
    expect(merged.NOCTURNE_LRCLIB_AUTH_REF).toBe('from the environment');
    expect(merged.PATH).toBeUndefined();
  });

  it('a missing, oversized or unreadable file configures nothing and never throws', () => {
    expect(readProviderConfigFile('/nope', { exists: () => false })).toEqual({});
    expect(readProviderConfigFile('/big', { exists: () => true, size: () => MAX_CONFIG_BYTES + 1, read: () => '{"lrclib":{"enabled":true}}' })).toEqual({});
    expect(readProviderConfigFile('/dir', { exists: () => true, size: () => null, read: () => '{}' })).toEqual({});
    expect(readProviderConfigFile('/x', { exists: () => true, size: () => 5, read: () => { throw new Error('EACCES'); } })).toEqual({});
    expect(readProviderConfigFile('/ok', { exists: () => true, size: () => 60, read: () => '{"lrclib":{"enabled":true,"authorizationRef":"written OK 2026"}}' })).toMatchObject({ NOCTURNE_LRCLIB_ENABLED: '1' });
  });

  it('credentials never reach the renderer: provider status carries no key or reference', () => {
    const env = mergeProviderEnv(parseProviderConfigFile('{"musixmatch":{"enabled":true,"authorizationRef":"REF-SECRET-123","apiKey":"KEY-SECRET-456"}}'), {});
    const svc = new LyricsService(createRemoteProviders(env));
    const wire = JSON.stringify(svc.listProviders());
    expect(wire).not.toContain('KEY-SECRET-456');
    expect(wire).not.toContain('REF-SECRET-123');
    // 3.3.0: fully configured, yet still held back because this build lacks Musixmatch's display obligations.
    expect(svc.listProviders().find((p) => p.id === 'musixmatch')?.state).toBe('obligations-pending');
  });

  it('SIMULATED authorized LRCLIB (fake HTTP, not the live service): retrieval runs automatically and only the allowed host is addressed', async () => {
    const urls: string[] = [];
    const fetchImpl: FetchLike = async (url) => {
      urls.push(url);
      if (url.includes('/api/search')) return ok([{ id: 7, trackName: 'Song A', artistName: 'Artist A', albumName: 'Album A', duration: 200, plainLyrics: 'x', syncedLyrics: LRC_A }]);
      return ok({ id: 7, syncedLyrics: LRC_A, plainLyrics: 'x' });
    };
    const lrclib = createLrclibProvider({ NOCTURNE_LRCLIB_ENABLED: '1', NOCTURNE_LRCLIB_AUTH_REF: 'written confirmation 2026-07-01' }, { fetchImpl, sleep: noSleep });
    const r = rig([lrclib]);
    expect(r.service.listProviders()[0]).toMatchObject({ id: 'lrclib', configured: true, state: 'ready' });
    r.push(A({ positionMs: 4000 }));
    await settle();
    await settle();
    expect(r.s.getState().lyrics).toMatchObject({ phase: 'ready', timingMode: 'line-estimated' });
    expect(urls.length).toBeGreaterThanOrEqual(1); // /api/get or /api/search
    expect(urls.every((u) => new URL(u).hostname === 'lrclib.net')).toBe(true);
  });
});
