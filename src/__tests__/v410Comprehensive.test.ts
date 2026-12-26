import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { PlaybackClock } from '../engine/playbackClock';
import { CachedProvider } from '../providers/lyrics/cachedProvider';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import type { LyricsCandidate, LyricsSourceProvider } from '../providers/lyrics/types';
import { detectLyricsLanguage, UNSUPPORTED_LANGUAGE_MESSAGE } from '../services/lyrics/languageDetector';
import { CACHE_KEY, LEGACY_CACHE_KEY, LyricsCache } from '../services/lyrics/lyricsCache';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { MusicSession } from '../services/musicSession';
import { DEFAULT_SETTINGS, SETTINGS_KEY, SettingsStore } from '../services/settings';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';
import { APP_USER_AGENT_PRODUCT } from '../../electron/lyrics/providers/providerConfig';

const root = path.resolve(__dirname, '..', '..');

function memStorage(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
  };
}

function createFakeMedia(): { provider: MediaMetadataProvider; push: (w: MediaWireState) => void } {
  let listener: ((w: MediaWireState) => void) | null = null;
  return {
    provider: {
      id: 'fake-smtc',
      subscribe(fn) {
        listener = fn;
        return () => {
          listener = null;
        };
      },
    },
    push: (w) => listener?.(w),
  };
}

describe('4.1.0 Defect Regressions, Privacy, Caching, Sync & Packaging', () => {
  it('fixes Defect 1 & 2: 3 English + 1 Tamil or 1 Spanish line is NEVER classified as entirely english', () => {
    const threeEnOneTamil =
      '[00:05.00]Walking through the midnight rain\n' +
      '[00:10.00]Searching for a spark of light\n' +
      '[00:15.00]Hold me close until the dawn\n' +
      '[00:20.00]என்னை மறவாதே என் உயிரே';
    const rTa = detectLyricsLanguage(threeEnOneTamil, 'lrc');
    expect(rTa.classification).toBe('mixed');
    expect(rTa.filteredText).toContain('Walking through the midnight rain');
    expect(rTa.filteredText).not.toContain('மறவாதே');
    expect(rTa.filteredText).toContain('[00:15.00]');

    const threeEnOneSpanish =
      '[00:05.00]Dancing in the golden light\n' +
      '[00:10.00]Everything will be alright\n' +
      '[00:15.00]Hold me close until the dawn\n' +
      '[00:20.00]Quiero bailar contigo toda la noche';
    const rEs = detectLyricsLanguage(threeEnOneSpanish, 'lrc');
    expect(rEs.classification).toBe('mixed');
    expect(rEs.filteredText).toContain('Dancing in the golden light');
    expect(rEs.filteredText).not.toContain('Quiero');
  });

  it('covers all 8 privacy & onboarding scenarios with zero pre-consent network requests', async () => {
    // 1. Fresh installation
    const storage = memStorage();
    const s1 = new SettingsStore(storage);
    expect(DEFAULT_SETTINGS.autoDiscovery).toBe(false);
    expect(DEFAULT_SETTINGS.onboardingCompleted).toBe(false);
    expect(s1.get().autoDiscovery).toBe(false);
    expect(s1.canUseOnlineLyrics()).toBe(false);

    // 2. First launch without consent -> zero remote requests
    let searches = 0;
    const remote: LyricsSourceProvider = {
      info: { id: 'lrclib', authorization: 'licensed', dataTransmitted: 'title, artist', remote: true, priority: 20, cachePolicy: { metadataTtlMs: 60_000, textTtlMs: 86_400_000, persist: true } },
      search: async () => {
        searches++;
        return { status: 'none' };
      },
      load: async () => null,
    };
    const resolver = new LyricsResolver([remote], {
      isEnabled: (p) => !p.info.remote || s1.canUseOnlineLyrics(),
      englishOnly: () => s1.get().englishOnly,
    });
    const media = createFakeMedia();
    const timeline = new LyricsTimelineEngine();
    const session = new MusicSession({
      timeline,
      provider: media.provider,
      resolver,
      library: new LyricsLibrary(storage),
      settings: s1,
      loadDemo: () => undefined,
    });
    session.start();
    media.push({ provider: 'available', session: true, app: 'Spotify.exe', title: 'Test Song', artist: 'Test Artist', status: 'playing', positionMs: 1000, durationMs: 180000 });
    await new Promise((r) => setTimeout(r, 20));
    expect(searches).toBe(0);
    expect(session.getState().lyrics.phase).toBe('not-configured');

    // 3. Dismissing onboarding (without clicking Accept) keeps online discovery disabled
    expect(s1.canUseOnlineLyrics()).toBe(false);
    expect(searches).toBe(0);

    // 4. Accepting online discovery enables lookup
    s1.update({ onboardingCompleted: true, autoDiscovery: true });
    expect(s1.canUseOnlineLyrics()).toBe(true);
    await new Promise((r) => setTimeout(r, 20));
    expect(searches).toBe(1);

    // 5. Selecting offline mode disables lookup
    s1.update({ onboardingCompleted: true, autoDiscovery: false });
    expect(s1.canUseOnlineLyrics()).toBe(false);

    // 6. Revoking consent stops further online lookups
    s1.update({ autoDiscovery: true, onboardingCompleted: true });
    s1.update({ autoDiscovery: false });
    const countBefore = searches;
    media.push({ provider: 'available', session: true, app: 'Spotify.exe', title: 'Another Song', artist: 'Artist Two', status: 'playing', positionMs: 0, durationMs: 180000 });
    await new Promise((r) => setTimeout(r, 20));
    expect(searches).toBe(countBefore);

    // 7. Restarting application preserves user choice
    s1.update({ onboardingCompleted: true, autoDiscovery: true });
    const sRestarted = new SettingsStore(storage);
    expect(sRestarted.canUseOnlineLyrics()).toBe(true);

    // 8. Upgrading from older V4.0.0 settings (autoDiscovery: true, onboardingCompleted: false) forces autoDiscovery: false
    const legacyStorage = memStorage();
    legacyStorage.setItem(SETTINGS_KEY, JSON.stringify({ autoDiscovery: true, onboardingCompleted: false, englishOnly: true }));
    const sUpgraded = new SettingsStore(legacyStorage);
    expect(sUpgraded.get().onboardingCompleted).toBe(false);
    expect(sUpgraded.get().autoDiscovery).toBe(false);
    expect(sUpgraded.canUseOnlineLyrics()).toBe(false);

    session.dispose();
  });

  it('enforces English-only filtering on manual imports (LRC, Enhanced LRC, TXT) and preserves timestamps for mixed', async () => {
    const storage = memStorage();
    const settings = new SettingsStore(storage);
    const library = new LyricsLibrary(storage);
    const timeline = new LyricsTimelineEngine();
    const media = createFakeMedia();
    const session = new MusicSession({
      timeline,
      provider: media.provider,
      resolver: new LyricsResolver([new LocalLibraryProvider(library)], { englishOnly: () => settings.get().englishOnly }),
      library,
      settings,
      loadDemo: () => undefined,
    });
    session.start();

    const nonEnImport = await session.importLyrics({
      kind: 'lrc',
      text: '[00:05.00]காதல் என்பது தேனில் ஊறிய நிலவு\n[00:10.00]உன் கண்கள் பேசும் மௌன மொழி',
      meta: { title: 'Tamil Song', artist: 'Artist' },
      useForCurrentTrack: false,
    });
    expect(nonEnImport.ok).toBe(false);
    if (!nonEnImport.ok) expect(nonEnImport.error).toBe(UNSUPPORTED_LANGUAGE_MESSAGE);

    const mixedImport = await session.importLyrics({
      kind: 'lrc',
      text: '[00:05.00]Walking through the midnight rain\n[00:10.00]Holding onto every dream\n[00:15.00]என்னை மறவாதே என் உயிரே',
      meta: { title: 'Mixed Song', artist: 'Artist' },
      useForCurrentTrack: false,
    });
    expect(mixedImport.ok).toBe(true);
    const saved = library.list().find((e) => e.meta.title === 'Mixed Song');
    expect(saved?.text).toContain('[00:05.00]Walking through the midnight rain');
    expect(saved?.text).not.toContain('மறவாதே');

    session.dispose();
  });

  it('revalidates legacy v1 cache entries and supports restart-resilient offline cache recovery', async () => {
    const storage = memStorage();
    // Seed legacy v1 cache with 1 English entry and 1 non-English entry
    const future = Date.now() + 86_400_000;
    storage.setItem(
      LEGACY_CACHE_KEY,
      JSON.stringify([
        { providerId: 'lrclib', id: '101', value: '[00:01.00]Walking through the midnight rain tonight', expires: future },
        { providerId: 'lrclib', id: '102', value: '[00:01.00]காதல் என்பது தேனில் ஊறிய நிலவு', expires: future },
      ]),
    );
    const cache1 = new LyricsCache(storage);
    expect(cache1.getText('lrclib', '101')).toContain('Walking');
    expect(cache1.getText('lrclib', '102')).toBeUndefined(); // non-English legacy entry dropped!

    // Persist a full v2 entry with metadata and recover it after simulated restart while offline
    let online = true;
    const fakeRemote: LyricsSourceProvider = {
      info: { id: 'lrclib', authorization: 'licensed', dataTransmitted: 'title, artist', remote: true, priority: 20, cachePolicy: { metadataTtlMs: 60_000, textTtlMs: 86_400_000, persist: true } },
      search: async (q) => ({
        status: 'match',
        candidate: { id: '555', providerId: 'lrclib', meta: q, pinned: false, match: { score: 1, strong: true, reasons: ['exact'] } },
      }),
      load: async (c: LyricsCandidate) => ({
        id: c.id,
        providerId: 'lrclib',
        kind: 'lrc',
        text: '[00:02.00]Stars are shining in the sky tonight\n[00:06.00]Hold me close until the morning light',
        meta: c.meta,
        credit: { attribution: 'Lyrics from LRCLIB' },
      }),
    };

    const cached1 = new CachedProvider(fakeRemote, cache1, () => online);
    const ac = new AbortController();
    const sOut = await cached1.search({ title: 'Starlight', artist: 'Nocturne Band' }, ac.signal);
    expect(sOut.status).toBe('match');
    if (sOut.status === 'match') {
      await cached1.load(sOut.candidate, ac.signal);
    }
    expect(storage.getItem(CACHE_KEY)).toContain('Stars are shining');

    // Simulate app restart while offline
    online = false;
    const cacheAfterRestart = new LyricsCache(storage);
    const cachedAfterRestart = new CachedProvider(fakeRemote, cacheAfterRestart, () => online);
    const offlineSearch = await cachedAfterRestart.search({ title: 'Starlight', artist: 'Nocturne Band' }, ac.signal);
    expect(offlineSearch.status).toBe('match');
    if (offlineSearch.status === 'match') {
      const offlineDoc = await cachedAfterRestart.load(offlineSearch.candidate, ac.signal);
      expect(offlineDoc?.text).toContain('Stars are shining');
      expect(offlineDoc?.credit?.attribution).toBe('Lyrics from LRCLIB');
    }
  });

  it('rejects out-of-order PlaybackClock events and corrects seeks well under 500ms', () => {
    const clock = new PlaybackClock();
    clock.observe({ positionMs: 10_000, durationMs: 180_000, playing: true, trackKey: 't1', at: 1000 });
    clock.observe({ positionMs: 11_000, durationMs: 180_000, playing: true, trackKey: 't1', at: 2000 });
    // Out-of-order event (at: 1500 < lastAcceptedAt: 2000) must be rejected
    const ooo = clock.observe({ positionMs: 5_000, durationMs: 180_000, playing: true, trackKey: 't1', at: 1500 });
    expect(ooo.kind).toBe('rejected');

    // Seek forward by 40s at t=2500 -> snap immediately (0ms correction latency)
    const t0 = performance.now();
    const seekRes = clock.observe({ positionMs: 51_500, durationMs: 180_000, playing: true, trackKey: 't1', at: 2500 });
    const reading = clock.read(2500);
    const elapsedMs = performance.now() - t0;
    expect(seekRes.kind).toBe('seek');
    expect(reading.positionMs).toBe(51_500);
    expect(elapsedMs).toBeLessThan(500);
  });

  it('handles rapid switching across 25 tracks without stale lyrics overwriting the final song', async () => {
    const storage = memStorage();
    const settings = new SettingsStore(storage);
    settings.update({ onboardingCompleted: true, autoDiscovery: true });
    const timeline = new LyricsTimelineEngine();
    const media = createFakeMedia();

    const slowProvider: LyricsSourceProvider = {
      info: { id: 'lrclib', authorization: 'licensed', dataTransmitted: 'title, artist', remote: true, priority: 20, cachePolicy: { metadataTtlMs: 60_000, textTtlMs: 86_400_000, persist: true } },
      search: async (q, signal) => {
        const delay = q.title === 'Track 25' ? 10 : 40;
        await new Promise<void>((resolve, reject) => {
          const t = setTimeout(resolve, delay);
          signal.addEventListener('abort', () => {
            clearTimeout(t);
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
        return {
          status: 'match',
          candidate: { id: q.title ?? 'id', providerId: 'lrclib', meta: q, pinned: false, match: { score: 1, strong: true, reasons: ['exact'] } },
        };
      },
      load: async (c) => ({
        id: c.id,
        providerId: 'lrclib',
        kind: 'lrc',
        text: `[00:01.00]Lyrics for ${c.meta.title} shining in the night sky`,
        meta: c.meta,
        credit: { attribution: 'Lyrics from LRCLIB' },
      }),
    };

    let loadedWords = '';
    timeline.subscribe((e) => {
      if (e.type === 'load') loadedWords = e.words.map((w) => w.text).join(' ');
    });
    const resolver = new LyricsResolver([slowProvider], {
      isEnabled: (p) => !p.info.remote || settings.canUseOnlineLyrics(),
      englishOnly: () => settings.get().englishOnly,
    });
    const session = new MusicSession({
      timeline,
      provider: media.provider,
      resolver,
      library: new LyricsLibrary(storage),
      settings,
      loadDemo: () => undefined,
    });
    session.start();

    for (let i = 1; i <= 25; i++) {
      media.push({
        provider: 'available',
        session: true,
        app: 'Spotify.exe',
        title: `Track ${i}`,
        artist: 'Rapid Tester',
        status: 'playing',
        positionMs: 1000,
        durationMs: 180000,
      });
    }

    await new Promise((r) => setTimeout(r, 120));
    const st = session.getState();
    expect(st.lyrics.phase).toBe('ready');
    expect(st.lyrics.title).toBe('Track 25');
    expect(loadedWords).toContain('Track 25');
    expect(loadedWords).not.toContain('Track 1 ');

    session.dispose();
  });

  it('verifies V4.1.0 package metadata, User-Agent, and NSIS + Portable Windows build targets', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      version: string;
      build: { win: { target: Array<{ target: string; arch: string[] }> }; portable?: { artifactName?: string } };
    };
    expect(pkg.version).toBe('6.1.1');
    expect(APP_USER_AGENT_PRODUCT).toBe('NOCTURNE/6.1.1');
    const targets = pkg.build.win.target.map((t) => t.target);
    expect(targets).toContain('nsis');
    expect(targets).toContain('portable');
    expect(pkg.build.portable?.artifactName).toBe('NOCTURNE-${version}-Portable.${ext}');
  });
});
