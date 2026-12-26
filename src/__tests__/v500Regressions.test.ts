import { describe, expect, it } from 'vitest';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import type { LyricsSourceProvider } from '../providers/lyrics/types';
import { detectLyricsLanguage, enforceEnglishPolicy } from '../services/lyrics/languageDetector';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { MusicSession } from '../services/musicSession';
import { SettingsStore } from '../services/settings';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';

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

describe('V5.0 Defect A, B, C, D & Demo-Fallback Regressions', () => {
  it('Defect A: English document with ambiguous lines is sanitized through enforceEnglishPolicy and never bypasses unfiltered', async () => {
    const lrcWithAmbiguous = [
      '[00:02.00] Walking through the quiet city streets tonight',
      '[00:06.00] zqxw vbnm kljh pqrs',
      '[00:10.00] Looking at the silver stars above the trees',
      '[00:14.00] mnbv cxzl kjhg fdsa',
      '[00:18.00] Everything is shining when you are with me',
    ].join('\n');

    const det = detectLyricsLanguage(lrcWithAmbiguous, 'lrc');
    expect(det.classification).toBe('english');
    expect(det.filteredText).toBeDefined();
    expect(det.filteredText).not.toContain('zqxw');
    expect(det.filteredText).not.toContain('mnbv');
    expect(det.filteredText).toContain('[00:10.00] Looking at the silver stars above the trees');

    const policy = enforceEnglishPolicy(lrcWithAmbiguous, 'lrc', { englishOnly: true });
    expect(policy.status).toBe('ready');
    if (policy.status === 'ready') {
      expect(policy.text).not.toContain('zqxw');
      expect(policy.text).not.toContain('mnbv');
    }

    const provider: LyricsSourceProvider = {
      info: { id: 'fake', authorization: 'licensed', dataTransmitted: 'title, artist', remote: true, priority: 20 },
      search: async (meta) => ({
        status: 'match',
        candidate: { id: '1', providerId: 'fake', meta, pinned: false, match: { score: 1, strong: true, reasons: ['exact'] } },
      }),
      load: async (c) => ({ id: c.id, providerId: 'fake', kind: 'lrc', text: lrcWithAmbiguous, meta: c.meta }),
    };
    const resolver = new LyricsResolver([provider], { englishOnly: () => true });
    const res = await resolver.resolve({ title: 'Clean Stars', artist: 'Test' });
    expect(res.status).toBe('ready');
    if (res.status === 'ready') {
      expect(res.document.text).not.toContain('zqxw');
      expect(res.document.text).not.toContain('mnbv');
    }
  });

  it('Defect B: legitimate English sentences containing dare, sore, mere, grand, hum, per, sin, era, encore are NOT rejected', () => {
    const sentences = [
      '[00:02.00] I dare you to walk across the grand hall tonight',
      '[00:06.00] My feet are sore from running a mere mile in the rain',
      '[00:10.00] Hum a quiet melody while the crowd shouts encore',
      '[00:14.00] Per the old rules of a forgotten era without sin',
      '[00:18.00] Koi swim beneath the moonlight in the silent garden',
    ].join('\n');

    const res = detectLyricsLanguage(sentences, 'lrc');
    expect(res.classification).toBe('english');
    expect(res.nonEnglishLineCount).toBe(0);
    expect(res.filteredText).toBeUndefined();
  });

  it('Defect C: suppresses minority foreign leakage (99 EN + 1 Tamil, 20 EN + 1 Spanish, EN+Korean, EN+Hindi, Romanized, EN+Japanese, embedded phrases)', () => {
    // 99 English + 1 Tamil
    const ninetyNineEnOneTa = [
      ...Array.from({ length: 99 }, (_, i) => `[00:${String(i).padStart(2, '0')}.00] Walking through the night sky line ${i + 1}`),
      '[02:00.00] என்னை மறவாதே என் உயிரே',
    ].join('\n');
    const r99 = detectLyricsLanguage(ninetyNineEnOneTa, 'lrc');
    expect(r99.classification).toBe('mixed');
    expect(r99.filteredText).not.toContain('மறவாதே');
    expect(r99.filteredText).toContain('Walking through the night sky line 99');

    // 20 English + 1 Spanish
    const twentyEnOneEs = [
      ...Array.from({ length: 20 }, (_, i) => `[00:${String(i).padStart(2, '0')}.00] Holding onto the light tonight line ${i + 1}`),
      '[01:00.00] Quiero bailar contigo toda la noche',
    ].join('\n');
    const r20 = detectLyricsLanguage(twentyEnOneEs, 'lrc');
    expect(r20.classification).toBe('mixed');
    expect(r20.filteredText).not.toContain('Quiero');

    // English verses + Korean chorus
    const enKorean = [
      '[00:05.00] Neon lights are glowing on the avenue',
      '[00:10.00] Every single moment leads me back to you',
      '[00:15.00] 사랑해 너를 영원히 기억할게',
      '[00:20.00] 내 손을 잡아줘 오늘 밤',
    ].join('\n');
    const rKo = detectLyricsLanguage(enKorean, 'lrc');
    expect(rKo.classification).toBe('mixed');
    expect(rKo.filteredText).not.toContain('사랑해');
    expect(rKo.filteredText).toContain('[00:05.00] Neon lights are glowing on the avenue');

    // Romanized Tamil + Hindi + Japanese + embedded phrase
    const mixedRomanized = [
      '[00:05.00] Dancing under the silver moon tonight',
      '[00:10.00] Ennai marakkadhe anbe uyire',
      '[00:15.00] Tumhare bina zindagi adhoori hai',
      '[00:20.00] Watashi no kokoro wa anata ni todoku',
      '[00:25.00] Dance with me mi corazon siempre',
      '[00:30.00] Morning light will carry us home again',
    ].join('\n');
    const rMix = detectLyricsLanguage(mixedRomanized, 'lrc');
    expect(rMix.classification).toBe('mixed');
    expect(rMix.filteredText).toContain('[00:05.00]');
    expect(rMix.filteredText).toContain('[00:30.00]');
    expect(rMix.filteredText).not.toContain('marakkadhe');
    expect(rMix.filteredText).not.toContain('zindagi');
    expect(rMix.filteredText).not.toContain('Watashi');
    expect(rMix.filteredText).not.toContain('corazon');
  });

  it('Section 5: never falls back to demo lyrics during an active Spotify session when lyrics are missing or unsupported', async () => {
    const timeline = new LyricsTimelineEngine();
    const media = createFakeMedia();
    let demoLoads = 0;
    const settings = new SettingsStore(null);
    settings.update({ onboardingCompleted: true, autoDiscovery: true });

    const remote: LyricsSourceProvider = {
      info: { id: 'lrclib', authorization: 'licensed', dataTransmitted: 'title, artist', remote: true, priority: 20 },
      search: async (q) => {
        if (q.title === 'Spanish Song') {
          return {
            status: 'match',
            candidate: { id: 'es1', providerId: 'lrclib', meta: q, pinned: false, match: { score: 1, strong: true, reasons: ['exact'] } },
          };
        }
        return { status: 'none' };
      },
      load: async (c) => ({
        id: c.id,
        providerId: 'lrclib',
        kind: 'lrc',
        text: '[00:02.00] Siempre te quiero en mi corazon\n[00:06.00] Nunca te voy a olvidar',
        meta: c.meta,
      }),
    };

    const resolver = new LyricsResolver([remote], {
      isEnabled: (p) => !p.info.remote || settings.canUseOnlineLyrics(),
      englishOnly: () => settings.get().englishOnly,
    });
    const session = new MusicSession({
      timeline,
      provider: media.provider,
      resolver,
      library: new LyricsLibrary(null),
      settings,
      loadDemo: () => {
        demoLoads++;
      },
    });
    session.start();

    // 1. Missing lyrics on active Spotify track
    media.push({ provider: 'available', session: true, app: 'Spotify.exe', title: 'Missing Song', artist: 'A', status: 'playing', positionMs: 1000, durationMs: 180000 });
    await new Promise((r) => setTimeout(r, 30));
    expect(session.getState().lyrics.phase).toBe('missing');
    expect(session.getState().source).toBe('music');
    expect(timeline.hasWords()).toBe(false);
    expect(demoLoads).toBe(0);

    // 2. Non-English song on active Spotify track
    media.push({ provider: 'available', session: true, app: 'Spotify.exe', title: 'Spanish Song', artist: 'B', status: 'playing', positionMs: 1000, durationMs: 180000 });
    await new Promise((r) => setTimeout(r, 30));
    expect(session.getState().lyrics.phase).toBe('unsupported-language');
    expect(session.getState().source).toBe('music');
    expect(timeline.hasWords()).toBe(false);
    expect(demoLoads).toBe(0);

    // 3. Explicit returnToDemo loads demo
    session.returnToDemo();
    expect(session.getState().source).toBe('demo');
    expect(demoLoads).toBe(1);

    session.dispose();
  });
});
