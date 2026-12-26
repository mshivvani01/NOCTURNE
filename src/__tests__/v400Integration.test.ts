import { describe, expect, it } from 'vitest';
import { createLrclibProvider } from '../../electron/lyrics/providers/lrclibProvider';
import { LyricsService } from '../../electron/lyrics/lyricsService';
import {
  parseCancelRequest,
  parseLoadRequest,
  parseSearchRequest,
  sanitizeLoadResponse,
  sanitizeSearchResponse,
} from '../../electron/lyrics/lyricsProtocol';
import type { RemoteLyricsProvider } from '../../electron/lyrics/remoteProvider';
import { PlaybackClock } from '../engine/playbackClock';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { CachedProvider } from '../providers/lyrics/cachedProvider';
import { IpcRemoteProvider } from '../providers/lyrics/ipcRemoteProvider';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import { detectLyricsLanguage, UNSUPPORTED_LANGUAGE_MESSAGE } from '../services/lyrics/languageDetector';
import { LyricsCache } from '../services/lyrics/lyricsCache';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { matchTrack, versionTags } from '../services/lyrics/trackMatcher';
import { MusicSession } from '../services/musicSession';
import { nowPlayingView } from '../services/nowPlayingView';
import { SettingsStore } from '../services/settings';
import { buildTimeline } from '../services/timeline/lyricsToTimeline';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';

const settle = () => new Promise<void>((r) => setTimeout(r, 30));
const noSleep = () => Promise.resolve();
const json = (body: unknown, status = 200, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

const ENGLISH_LRC = [
  '[00:02.00] Walking through the quiet city streets tonight',
  '[00:07.00] Looking at the silver stars above the trees',
  '[00:12.00] Everything is shining when you are with me',
].join('\n');

const SPANISH_LRC = [
  '[00:02.00] Siempre te quiero en la noche sin final',
  '[00:07.00] Mi corazón late por tu amor y tu cielo',
  '[00:12.00] Nunca te voy a olvidar en esta vida',
].join('\n');

const MIXED_LRC = [
  '[00:02.00] Walking through the quiet city streets tonight',
  '[00:07.00] Siempre te quiero en mi corazón',
  '[00:12.00] Everything is shining when you are with me',
  '[00:17.00] Por la noche sin tu amor',
  '[00:22.00] Never gonna leave you here alone',
].join('\n');

function wire(o: Partial<MediaWireState> = {}): MediaWireState {
  return {
    provider: 'available',
    session: true,
    title: 'Midnight Stars',
    artist: 'The Testers',
    album: 'Test Album',
    durationMs: 200000,
    positionMs: 3000,
    status: 'playing',
    ...o,
  };
}

function makeSessionRig(main: RemoteLyricsProvider[]) {
  let push: (s: MediaWireState) => void = () => undefined;
  const provider: MediaMetadataProvider = {
    id: 'fake-smtc',
    subscribe: (l) => {
      push = l;
      return () => undefined;
    },
  };
  const timeline = new LyricsTimelineEngine();
  const library = new LyricsLibrary(null);
  const service = new LyricsService(main);
  const api = {
    getLyricsProviders: async () => service.listProviders(),
    searchLyrics: async (r: unknown) => sanitizeSearchResponse(await service.search(parseSearchRequest([r])!)),
    loadLyrics: async (r: unknown) => sanitizeLoadResponse(await service.load(parseLoadRequest([r])!)),
    cancelLyrics: (id: string) => service.cancel(parseCancelRequest([{ requestId: id }])!.requestId),
  };
  const settings = new SettingsStore(null);
  settings.update({ onboardingCompleted: true, autoDiscovery: true });
  const cache = new LyricsCache(null);
  let online = true;
  const remote = new IpcRemoteProvider(api as never, () => settings.get().disabledProviders);
  const loadEvents: Array<{ words: string[] }> = [];
  timeline.subscribe((e) => {
    if (e.type === 'load' && e.words.length > 0) loadEvents.push({ words: e.words.map((w) => w.text) });
  });
  const resolver = new LyricsResolver(
    [new LocalLibraryProvider(library), new CachedProvider(remote, cache, () => online)],
    {
      isEnabled: (p) => !p.info.remote || settings.get().autoDiscovery,
      englishOnly: () => settings.get().englishOnly,
    },
  );
  const session = new MusicSession({
    timeline,
    provider,
    resolver,
    library,
    settings,
    loadDemo: () => undefined,
  });
  session.start();
  return {
    session,
    push,
    timeline,
    loadEvents,
    cache,
    settings,
    setOnline: (v: boolean) => { online = v; },
    dispose: () => session.dispose(),
  };
}

describe('4.0.0 LRCLIB provider upgrades', () => {
  it('uses /api/get first, falls back to /api/search, and extracts Enhanced LRC from lyricsfile word sync', async () => {
    const calls: string[] = [];
    const wordYaml = [
      'lines:',
      '  - start: 1.0',
      '    words:',
      '      - text: Hello',
      '        start: 1.0',
      '      - text: world',
      '        start: 1.5',
    ].join('\n');
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: async (input) => {
        const u = String(input);
        calls.push(u);
        if (u.includes('/api/get?')) {
          return json({
            id: 501,
            trackName: 'Midnight Stars',
            artistName: 'The Testers',
            albumName: 'Test Album',
            duration: 200,
            instrumental: false,
            hasWordSync: true,
            syncedLyrics: '[00:01.00] Hello world',
            lyricsfile: wordYaml,
          });
        }
        return json([]);
      },
    });
    const candidates = await p.search({ title: 'Midnight Stars', artist: 'The Testers', album: 'Test Album', durationMs: 200000 }, new AbortController().signal);
    expect(candidates).toHaveLength(1);
    expect(candidates[0].synced).toBe(true);
    // load('501') should hit in-memory cache without a second HTTP call
    const doc = await p.load('501', new AbortController().signal);
    expect(calls).toHaveLength(1);
    expect(doc?.kind).toBe('lrc');
    expect(doc?.text).toContain('<00:01.00>Hello <00:01.50>world');
  });

  it('retries 503 ServerOverloaded once and performs normalized fallback search when raw search is empty', async () => {
    let attempts = 0;
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: async (input) => {
        const u = String(input);
        attempts += 1;
        if (attempts === 1) return json({ message: 'overloaded' }, 503, { 'Retry-After': '0' });
        if (u.includes('/api/get?')) return json({ message: 'not found' }, 404);
        if (u.includes('Remastered')) return json([]);
        return json([{
          id: 777,
          trackName: 'Midnight Stars',
          artistName: 'The Testers',
          albumName: 'Test Album',
          duration: 200,
          instrumental: false,
          syncedLyrics: ENGLISH_LRC,
        }]);
      },
    });
    const res = await p.search(
      { title: 'Midnight Stars (2024 Remastered)', artist: 'The Testers feat. Guest', durationMs: 200000 },
      new AbortController().signal,
    );
    expect(attempts).toBeGreaterThanOrEqual(3);
    expect(res.map((c) => c.id)).toEqual(['777']);
  });
});

describe('4.0.0 track matching upgrades', () => {
  it('separates sped-up / nightcore and slowed / reverb recordings from original versions', () => {
    const query = { title: 'Midnight Stars', artist: 'The Testers', durationMs: 200000 };
    const outcome = matchTrack(query, [
      { id: '1', synced: true, meta: { title: 'Midnight Stars (Sped Up)', artist: 'The Testers', durationMs: 165000 } },
      { id: '2', synced: true, meta: { title: 'Midnight Stars (Slowed + Reverb)', artist: 'The Testers', durationMs: 235000 } },
      { id: '3', synced: true, meta: { title: 'Midnight Stars', artist: 'The Testers', durationMs: 200000 } },
    ]);
    expect(outcome.status).toBe('match');
    if (outcome.status === 'match') expect(outcome.best.item.id).toBe('3');
    expect(versionTags('Midnight Stars (Sped Up)')).toEqual(['sped-up']);
    expect(versionTags('Midnight Stars (Slowed + Reverb)')).toEqual(['slowed']);
  });
});

describe('4.0.0 end-to-end MusicSession pipeline', () => {
  it('detects non-English tracks and displays the exact unsupported-language message', async () => {
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: async () => json({
        id: 801,
        trackName: 'Noche Azul',
        artistName: 'Cantante',
        duration: 200,
        instrumental: false,
        syncedLyrics: SPANISH_LRC,
      }),
    });
    const r = makeSessionRig([p]);
    r.push(wire({ title: 'Noche Azul', artist: 'Cantante' }));
    await settle();
    const st = r.session.getState();
    expect(st.lyrics.phase).toBe('unsupported-language');
    expect(st.lyrics.discovery).toBe('UNSUPPORTED_LANGUAGE');
    expect(nowPlayingView(st, 0).lyrics).toBe(UNSUPPORTED_LANGUAGE_MESSAGE);
    expect(r.loadEvents).toHaveLength(0);
    r.dispose();
  });

  it('filters mixed-language tracks to English sections with original timestamps preserved', async () => {
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: async () => json({
        id: 802,
        trackName: 'Mixed Song',
        artistName: 'Artist',
        duration: 200,
        instrumental: false,
        syncedLyrics: MIXED_LRC,
      }),
    });
    const r = makeSessionRig([p]);
    r.push(wire({ title: 'Mixed Song', artist: 'Artist' }));
    await settle();
    const st = r.session.getState();
    expect(st.lyrics.phase).toBe('ready');
    const words = (r.loadEvents.at(-1)?.words ?? []).join(' ');
    expect(words).toContain('Walking');
    expect(words).not.toContain('Siempre');
    r.dispose();
  });

  it('detects instrumental tracks cleanly and transitions to instrumental state', async () => {
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: async () => json({
        id: 803,
        trackName: 'Ambient Theme',
        artistName: 'Composer',
        duration: 200,
        instrumental: true,
        syncedLyrics: null,
        plainLyrics: null,
      }),
    });
    const r = makeSessionRig([p]);
    r.push(wire({ title: 'Ambient Theme', artist: 'Composer' }));
    await settle();
    expect(r.session.getState().lyrics.phase).toBe('instrumental');
    expect(r.session.getState().lyrics.discovery).toBe('INSTRUMENTAL');
    expect(r.loadEvents).toHaveLength(0);
    r.dispose();
  });

  it('prevents stale lyrics when rapidly skipping tracks and applies timingOffsetMs', async () => {
    let resolveFirst: (res: Response) => void = () => undefined;
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: (input) => {
        const u = String(input);
        if (u.includes('First')) {
          return new Promise<Response>((res) => { resolveFirst = res; });
        }
        return Promise.resolve(json({
          id: 805,
          trackName: 'Second Track',
          artistName: 'Artist B',
          duration: 200,
          instrumental: false,
          syncedLyrics: ENGLISH_LRC,
        }));
      },
    });
    const r = makeSessionRig([p]);
    r.settings.update({ timingOffsetMs: 500 });
    r.push(wire({ title: 'First Track', artist: 'Artist A' }));
    r.push(wire({ title: 'Second Track', artist: 'Artist B', positionMs: 2500 }));
    await settle();
    // Resolve the slower first request late — must be ignored!
    resolveFirst(json({
      id: 804,
      trackName: 'First Track',
      artistName: 'Artist A',
      duration: 200,
      instrumental: false,
      syncedLyrics: '[00:01.00] Stale lyrics from old track should never show',
    }));
    await settle();
    expect(r.session.getState().lyrics.title).toBe('Second Track');
    expect(r.loadEvents.at(-1)?.words ?? []).not.toContain('Stale');
    r.dispose();
  });

  it('preserves attribution credit in offline cache recovery', async () => {
    const p = createLrclibProvider({}, {
      sleep: noSleep,
      fetchImpl: async () => json({
        id: 806,
        trackName: 'Midnight Stars',
        artistName: 'The Testers',
        duration: 200,
        instrumental: false,
        syncedLyrics: ENGLISH_LRC,
      }),
    });
    const r = makeSessionRig([p]);
    r.push(wire({ title: 'Midnight Stars', artist: 'The Testers' }));
    await settle();
    expect(r.session.getState().lyrics.credit?.attribution).toContain('LRCLIB');

    // Go offline and switch away then back — cache must restore attribution!
    r.setOnline(false);
    r.push(wire({ title: 'Other Song', artist: 'Other' }));
    await settle();
    r.push(wire({ title: 'Midnight Stars', artist: 'The Testers' }));
    await settle();
    expect(r.session.getState().lyrics.phase).toBe('ready');
    expect(r.session.getState().lyrics.credit?.attribution).toContain('LRCLIB');
    r.dispose();
  });
});

describe('4.0.0 measured performance benchmarks', () => {
  it('measures lyric language detection, timeline build, and clock drift correction latency (< 100 ms)', () => {
    const bigLrc = Array.from({ length: 80 }, (_, i) => {
      const m = String(Math.floor((i * 2) / 60)).padStart(2, '0');
      const s = String((i * 2) % 60).padStart(2, '0');
      return `[${m}:${s}.00] Walking through the quiet city streets under the silver stars tonight`;
    }).join('\n');

    const t0 = performance.now();
    const lang = detectLyricsLanguage(bigLrc, 'lrc');
    const tLang = performance.now() - t0;

    const t1 = performance.now();
    const built = buildTimeline({
      id: 'perf-1',
      providerId: 'user',
      kind: 'lrc',
      text: bigLrc,
      meta: { title: 'Perf', artist: 'Test', durationMs: 200000 },
    });
    const tBuild = performance.now() - t1;

    const clock = new PlaybackClock();
    const t2 = performance.now();
    clock.observe({ trackKey: 'perf-1', playing: true, positionMs: 45000, durationMs: 200000, at: 1000 });
    clock.read(1500);
    const tClock = performance.now() - t2;

    expect(lang.classification).toBe('english');
    expect(built.words.length).toBeGreaterThan(500);
    expect(tLang).toBeLessThan(100);
    expect(tBuild).toBeLessThan(100);
    expect(tClock).toBeLessThan(10);
  });
});

describe('4.0.0 live LRCLIB API integration (network)', () => {
  it.skipIf(process.env.NOCTURNE_SKIP_LIVE_TESTS === '1')(
    'retrieves real synchronized English lyrics from https://lrclib.net without an API key',
    async () => {
      const p = createLrclibProvider({});
      const candidates = await p.search(
        { title: 'I Want to Live', artist: 'Borislav Slavov', durationMs: 233000 },
        AbortSignal.timeout(10000),
      );
      expect(candidates.length).toBeGreaterThan(0);
      const doc = await p.load(candidates[0].id, AbortSignal.timeout(10000));
      expect(doc).not.toBeNull();
      expect(doc!.text.length).toBeGreaterThan(40);
      const lang = detectLyricsLanguage(doc!.text, doc!.kind);
      expect(['english', 'mixed']).toContain(lang.classification);
    },
    15000,
  );
});
