import { describe, expect, it } from 'vitest';
import { LyricsService } from '../../electron/lyrics/lyricsService';
import { cleanBacklink, parseLoadRequest, parseSearchRequest, sanitizeLoadResponse, sanitizeProviders, sanitizeSearchResponse } from '../../electron/lyrics/lyricsProtocol';
import { createRemoteProviders, withObligations } from '../../electron/lyrics/providers';
import { createLrclibProvider } from '../../electron/lyrics/providers/lrclibProvider';
import { createMusixmatchProvider, MUSIXMATCH_PENDING_OBLIGATIONS } from '../../electron/lyrics/providers/musixmatchProvider';
import type { FetchLike } from '../../electron/lyrics/providers/http';
import { RemoteProviderError } from '../../electron/lyrics/remoteProvider';
import type { RemoteLyricsProvider, RemoteLyricsText, SafeQuery } from '../../electron/lyrics/remoteProvider';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { CachedProvider } from '../providers/lyrics/cachedProvider';
import { IpcRemoteProvider } from '../providers/lyrics/ipcRemoteProvider';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import { describeHealth, providerSummary } from '../services/lyrics/providerStatusView';
import { LyricsCache } from '../services/lyrics/lyricsCache';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { MusicSession } from '../services/musicSession';
import { creditLine, nowPlayingView } from '../services/nowPlayingView';
import { SettingsStore } from '../services/settings';
import type { MediaMetadataProvider, MediaWireState } from '../types/media';

/**
 * NOCTURNE 3.3.0. Nothing here contacts a live provider. HTTP is a scripted fake; the claims are about NOCTURNE's own
 * behaviour (gating, compliance fields, health, credit display), not about LRCLIB or Musixmatch being authorized or reachable.
 */

const sig = (): AbortSignal => new AbortController().signal;
const noSleep = async (): Promise<void> => undefined;
const json = (body: unknown, status = 200): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const mock = (handler: (url: string) => Response | Promise<Response>): { f: FetchLike; urls: string[] } => {
  const urls: string[] = [];
  return { urls, f: async (url) => (urls.push(url), handler(url)) };
};
const MXM_ON = { NOCTURNE_MUSIXMATCH_ENABLED: '1', NOCTURNE_MUSIXMATCH_AUTH_REF: 'agreement 123, 2026-01-01', NOCTURNE_MUSIXMATCH_API_KEY: 'k' };
const LRCLIB_ON = { NOCTURNE_LRCLIB_ENABLED: '1', NOCTURNE_LRCLIB_AUTH_REF: 'email from maintainer, kept in vault' };
const env = (code: number, body?: unknown): unknown => ({ message: { header: { status_code: code }, ...(body ? { body } : {}) } });

describe('3.3.0 Musixmatch stays dormant until its display obligations exist', () => {
  it('a fully configured Musixmatch is still NOT active in the production registry', () => {
    const list = createRemoteProviders(MXM_ON);
    const mxm = list.find((p) => p.id === 'musixmatch')!;
    expect(mxm.isConfigured()).toBe(false);
    expect(mxm.dormantReason?.()).toBe('obligations-pending');
    expect(mxm.obligationsPending?.().length).toBeGreaterThan(0);
  });

  it('the gate adds no new way in: without enable/permission/key the original reason is reported', () => {
    expect(createRemoteProviders({ NOCTURNE_LRCLIB_ENABLED: '0' }).map((p) => p.dormantReason?.())).toEqual(['disabled', 'disabled']);
    expect(createRemoteProviders({}).map((p) => p.dormantReason?.())).toEqual(['disabled', null]);
    expect(createRemoteProviders({ NOCTURNE_MUSIXMATCH_ENABLED: '1' }).find((p) => p.id === 'musixmatch')?.dormantReason?.()).toBe('permission-required');
    const noKey = { NOCTURNE_MUSIXMATCH_ENABLED: '1', NOCTURNE_MUSIXMATCH_AUTH_REF: 'agreement 123, 2026-01-01' };
    expect(createRemoteProviders(noKey).find((p) => p.id === 'musixmatch')?.dormantReason?.()).toBe('credentials-required');
  });

  it('while the gate holds, the service sends zero requests and reports no-provider', async () => {
    const m = mock(() => json(env(200, { track_list: [] })));
    const svc = new LyricsService([withObligations(createMusixmatchProvider(MXM_ON, { fetchImpl: m.f, sleep: noSleep }), MUSIXMATCH_PENDING_OBLIGATIONS)]);
    expect(await svc.search({ requestId: 'r1', title: 'Song' })).toEqual({ status: 'no-provider' });
    expect(await svc.load({ requestId: 'r2', providerId: 'musixmatch', id: '1' })).toEqual({ status: 'none' });
    expect(m.urls).toHaveLength(0);
  });

  it('the status list explains the block and never contains the key', () => {
    const svc = new LyricsService(createRemoteProviders(MXM_ON));
    const mxm = svc.listProviders().find((p) => p.id === 'musixmatch')!;
    expect(mxm).toMatchObject({ configured: false, state: 'obligations-pending' });
    expect(mxm.obligationsPending.join(' ')).toMatch(/tracking script/i);
    expect(JSON.stringify(svc.listProviders())).not.toContain('"k"');
    expect(providerSummary(mxm, 0).join(' ')).toMatch(/does not yet implement/);
  });

  it('with the obligation list emptied (a future build that implements them) the same adapter works - the gate is the only thing in the way', () => {
    const mxm = createRemoteProviders(MXM_ON, []).find((p) => p.id === 'musixmatch')!;
    expect(mxm.isConfigured()).toBe(true);
  });

  it('LRCLIB is not touched by the Musixmatch gate', () => {
    expect(createRemoteProviders(LRCLIB_ON).find((p) => p.id === 'lrclib')?.isConfigured()).toBe(true);
  });
});

describe('3.3.0 Musixmatch compliance fields (adapter against fake HTTP only)', () => {
  const lyricsReply = (extra: Record<string, unknown>): unknown => env(200, { lyrics: { lyrics_body: 'hello world', lyrics_copyright: 'Lyrics \u00a9 Some Publisher', backlink_url: 'https://www.musixmatch.com/lyrics/x/y', ...extra } });
  const noSubtitle = (url: string): Response => (url.includes('track.subtitle.get') ? json(env(404)) : json(lyricsReply({})));

  it('returns the rights-holder line and a validated backlink with plain lyrics', async () => {
    const p = createMusixmatchProvider(MXM_ON, { fetchImpl: mock(noSubtitle).f, sleep: noSleep });
    const out = await p.load('42', sig());
    expect(out).toMatchObject({ kind: 'txt', copyright: 'Lyrics \u00a9 Some Publisher', backlinkUrl: 'https://www.musixmatch.com/lyrics/x/y', attribution: 'Lyrics powered by Musixmatch' });
  });

  it('refuses lyrics the API marks restricted for this country/plan', async () => {
    for (const flag of [1, true, '1']) {
      const p = createMusixmatchProvider(MXM_ON, { fetchImpl: mock((u) => (u.includes('subtitle') ? json(env(404)) : json(lyricsReply({ restricted: flag })))).f, sleep: noSleep });
      expect(await p.load('42', sig())).toBeNull();
    }
  });

  it('refuses restricted synced lyrics too', async () => {
    const m = mock((u) => (u.includes('subtitle') ? json(env(200, { subtitle: { subtitle_body: '[00:01.00] hi', restricted: 1 } })) : json(env(404))));
    const p = createMusixmatchProvider(MXM_ON, { fetchImpl: m.f, sleep: noSleep });
    expect(await p.load('42', sig())).toBeNull();
  });

  it('drops a backlink that is not plain https', async () => {
    for (const bad of ['http://www.musixmatch.com/x', 'javascript:alert(1)', 'https://user:pw@www.musixmatch.com/x', 'https://www.musixmatch.com:8443/x', 'not a url', 'https://localhost/x']) {
      const p = createMusixmatchProvider(MXM_ON, { fetchImpl: mock((u) => (u.includes('subtitle') ? json(env(404)) : json(lyricsReply({ backlink_url: bad })))).f, sleep: noSleep });
      expect((await p.load('42', sig()))?.backlinkUrl).toBeUndefined();
    }
  });

  it('carries the credit through the service reply and the wire sanitizer', async () => {
    const p = createMusixmatchProvider(MXM_ON, { fetchImpl: mock(noSubtitle).f, sleep: noSleep });
    const svc = new LyricsService([p]);
    const wire = sanitizeLoadResponse(await svc.load({ requestId: 'r1', providerId: 'musixmatch', id: '42' }));
    expect(wire).toMatchObject({ status: 'lyrics', copyright: 'Lyrics \u00a9 Some Publisher', backlinkUrl: 'https://www.musixmatch.com/lyrics/x/y' });
  });
});

describe('3.3.0 wire validation of the new fields', () => {
  it('cleanBacklink accepts only plain https', () => {
    expect(cleanBacklink('https://www.musixmatch.com/lyrics/a')).toBe('https://www.musixmatch.com/lyrics/a');
    for (const bad of [undefined, 5, '', 'ftp://x.com', 'http://x.com', 'https://a:b@x.com', 'https://x.com:444', 'https://' + 'a'.repeat(400) + '.com']) expect(cleanBacklink(bad)).toBeUndefined();
  });
  it('sanitizeLoadResponse cleans copyright and drops a hostile backlink', () => {
    const out = sanitizeLoadResponse({ status: 'lyrics', providerId: 'p', id: '1', kind: 'txt', text: 'x', copyright: 'A\u0000B\u202eC', backlinkUrl: 'javascript:alert(1)' });
    expect(out).toMatchObject({ status: 'lyrics', copyright: 'A B C' });
    expect('backlinkUrl' in out).toBe(false);
  });
  it('sanitizeProviders keeps valid health and survives junk', () => {
    const base = { id: 'p', displayName: 'P', authorization: 'authorized', configured: true, cachePolicy: {} };
    const ok = sanitizeProviders([{ ...base, health: { status: 'degraded', consecutiveFailures: 2, lastFailureCode: 'timeout', lastFailureAt: 5 }, obligationsPending: ['x'] }])[0];
    expect(ok.health).toEqual({ status: 'degraded', consecutiveFailures: 2, lastFailureCode: 'timeout', lastFailureAt: 5 });
    expect(ok.obligationsPending).toEqual(['x']);
    const junk = sanitizeProviders([{ ...base, health: { status: 'on fire', consecutiveFailures: -4, lastFailureCode: 'boom' }, obligationsPending: [1, null, 'ok'] }])[0];
    expect(junk.health).toEqual({ status: 'idle', consecutiveFailures: 0 });
    expect(junk.obligationsPending).toEqual(['ok']);
    expect(sanitizeProviders([base])[0].health).toEqual({ status: 'idle', consecutiveFailures: 0 });
  });
});

describe('3.3.0 provider health reporting', () => {
  class Scripted implements RemoteLyricsProvider {
    readonly id = 'fake';
    readonly displayName = 'Fake';
    readonly authorization = 'licensed' as const;
    readonly dataTransmitted = 'title';
    readonly synced = true;
    readonly wordTimestamps = false;
    readonly priority = 10;
    next: 'ok' | RemoteProviderError | 'hang' = 'ok';
    isConfigured(): boolean {
      return true;
    }
    async search(q: SafeQuery, signal: AbortSignal) {
      if (this.next === 'hang') return new Promise<never>((_, rej) => signal.addEventListener('abort', () => rej(new RemoteProviderError('error'))));
      if (this.next !== 'ok') throw this.next;
      return [{ providerId: 'fake', id: '1', title: q.title, synced: true }];
    }
    async load(): Promise<RemoteLyricsText | null> {
      return { kind: 'txt', text: 'x' };
    }
  }
  const state = (svc: LyricsService) => svc.listProviders()[0].health;

  it('is idle before any request and healthy after a success', async () => {
    const p = new Scripted();
    const svc = new LyricsService([p]);
    expect(state(svc)).toEqual({ status: 'idle', consecutiveFailures: 0 });
    await svc.search({ requestId: 'a', title: 'T' });
    expect(state(svc)).toMatchObject({ status: 'healthy', consecutiveFailures: 0 });
  });

  it('counts consecutive failures, remembers the code and recovers on the next success', async () => {
    const p = new Scripted();
    const svc = new LyricsService([p]);
    p.next = new RemoteProviderError('unavailable');
    await svc.search({ requestId: 'a', title: 'T' });
    await svc.search({ requestId: 'b', title: 'T' });
    expect(state(svc)).toMatchObject({ status: 'degraded', consecutiveFailures: 2, lastFailureCode: 'unavailable' });
    p.next = 'ok';
    await svc.search({ requestId: 'c', title: 'T' });
    expect(state(svc)).toMatchObject({ status: 'healthy', consecutiveFailures: 0 });
  });

  it('reports cooling-down after a rate limit, with the time it ends', async () => {
    let t = 1000;
    const p = new Scripted();
    const svc = new LyricsService([p], { now: () => t });
    p.next = new RemoteProviderError('rate-limited', 5000);
    await svc.search({ requestId: 'a', title: 'T' });
    expect(state(svc)).toMatchObject({ status: 'cooling-down', cooldownUntil: 6000, lastFailureCode: 'rate-limited' });
    t = 7000;
    expect(state(svc).status).toBe('degraded'); // cool-down over, but the last request still failed
  });

  it('a timeout is a failure of the provider', async () => {
    const p = new Scripted();
    p.next = 'hang';
    const svc = new LyricsService([p], { timeoutMs: 20 });
    expect(await svc.search({ requestId: 'a', title: 'T' })).toMatchObject({ status: 'timeout' });
    expect(state(svc)).toMatchObject({ status: 'degraded', lastFailureCode: 'timeout' });
  });

  it('cancelling a request because the track changed is NOT counted against the provider', async () => {
    const p = new Scripted();
    p.next = 'hang';
    const svc = new LyricsService([p], { timeoutMs: 5000 });
    const pending = svc.search({ requestId: 'a', title: 'T' });
    await new Promise((r) => setTimeout(r, 5));
    svc.cancel('a');
    await pending;
    expect(state(svc)).toEqual({ status: 'idle', consecutiveFailures: 0 });
  });

  it('describeHealth never claims more than was observed', () => {
    expect(describeHealth({ status: 'idle', consecutiveFailures: 0 }, 0)).toBe('No requests yet this session');
    expect(describeHealth({ status: 'healthy', consecutiveFailures: 0, lastOkAt: 1000 }, 61_000)).toMatch(/Working .* 1 min ago/);
    expect(describeHealth({ status: 'degraded', consecutiveFailures: 3, lastFailureCode: 'timeout', lastFailureAt: 1000 }, 3000)).toMatch(/3 requests failed: no response in time/);
    expect(describeHealth({ status: 'cooling-down', consecutiveFailures: 1, cooldownUntil: 9000 }, 4000)).toMatch(/retries in 5s/);
  });
});

describe('3.3.0 retrieved lyrics are shown with their source credit (3.2.0 dropped it)', () => {
  const LRC = '[00:00.00]alpha beta\n[00:10.00]gamma';
  const A = (o: Partial<MediaWireState> = {}): MediaWireState => ({ provider: 'available', session: true, title: 'Song A', artist: 'Artist A', album: 'Album A', status: 'playing', positionMs: 0, durationMs: 200000, ...o });
  const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

  class Credited implements RemoteLyricsProvider {
    readonly id = 'fake';
    readonly displayName = 'Fake';
    readonly authorization = 'licensed' as const;
    readonly dataTransmitted = 'title';
    readonly synced = true;
    readonly wordTimestamps = false;
    readonly priority = 10;
    constructor(private readonly credit: Partial<RemoteLyricsText>) {}
    isConfigured(): boolean {
      return true;
    }
    async search(q: SafeQuery) {
      return [{ providerId: 'fake', id: '1', title: q.title, artist: q.artist, album: q.album, durationMs: q.durationMs, synced: true }];
    }
    async load(): Promise<RemoteLyricsText | null> {
      return { kind: 'lrc', text: LRC, ...this.credit };
    }
  }

  function rig(main: RemoteLyricsProvider[], seedLocal = false) {
    let push: (s: MediaWireState) => void = () => undefined;
    const provider: MediaMetadataProvider = { id: 'fake', subscribe: (l) => ((push = l), () => undefined) };
    const timeline = new LyricsTimelineEngine();
    const library = new LyricsLibrary(null);
    if (seedLocal) library.put({ id: 'local-a', kind: 'lrc', text: LRC, meta: { title: 'Song A', artist: 'Artist A' }, trackKeys: [], addedAt: 1 });
    const service = new LyricsService(main);
    const api = {
      getLyricsProviders: async () => service.listProviders(),
      searchLyrics: async (r: unknown) => sanitizeSearchResponse(await service.search(parseSearchRequest([r])!)),
      loadLyrics: async (r: unknown) => sanitizeLoadResponse(await service.load(parseLoadRequest([r])!)),
      cancelLyrics: (id: string) => service.cancel(id),
    };
    const settings = new SettingsStore(null);
  settings.update({ onboardingCompleted: true, autoDiscovery: true, englishOnly: false });
    const remote = new IpcRemoteProvider(api as never, () => settings.get().disabledProviders);
    const resolver = new LyricsResolver([new LocalLibraryProvider(library), new CachedProvider(remote, new LyricsCache(null), () => true)], { isEnabled: (p) => !p.info.remote || settings.get().autoDiscovery });
    const s = new MusicSession({ timeline, provider, resolver, library, settings, loadDemo: () => void timeline.load(DEFAULT_SEQUENCE), now: () => 0 });
    s.start();
    return { s, push: (w: MediaWireState) => push(w) };
  }

  it('attribution, copyright and backlink travel provider -> IPC -> document -> session -> view', async () => {
    const r = rig([new Credited({ attribution: 'Lyrics from Fake', copyright: 'Lyrics \u00a9 Owner', backlinkUrl: 'https://fake.example/x' })]);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(r.s.getState().lyrics.credit).toEqual({ attribution: 'Lyrics from Fake', copyright: 'Lyrics \u00a9 Owner', backlinkUrl: 'https://fake.example/x' });
    expect(nowPlayingView(r.s.getState(), 0).credit).toBe('Lyrics from Fake \u00b7 Lyrics \u00a9 Owner \u00b7 https://fake.example/x');
  });

  it('the credit disappears with the lyrics when the track changes', async () => {
    const r = rig([new Credited({ attribution: 'Lyrics from Fake' })]);
    r.push(A());
    await settle();
    expect(nowPlayingView(r.s.getState(), 0).credit).toBe('Lyrics from Fake');
    r.push(A({ title: 'No Metadata Match', artist: 'Someone Else', album: 'Else' }));
    expect(nowPlayingView(r.s.getState(), 0).credit).toBe(''); // synchronously: nothing of the old song lingers
  });

  it('lyrics from the user\u2019s own library carry no credit line', async () => {
    const r = rig([new Credited({ attribution: 'Lyrics from Fake' })], true);
    r.push(A());
    await settle();
    expect(r.s.getState().lyrics.phase).toBe('ready');
    expect(r.s.getState().lyrics.credit).toBeUndefined();
    expect(nowPlayingView(r.s.getState(), 0).credit).toBe('');
  });

  it('a hostile backlink from a provider never reaches the view', async () => {
    const r = rig([new Credited({ attribution: 'Lyrics from Fake', backlinkUrl: 'javascript:alert(1)' })]);
    r.push(A());
    await settle();
    expect(nowPlayingView(r.s.getState(), 0).credit).toBe('Lyrics from Fake');
  });

  it('creditLine is empty without a credit and skips missing parts', () => {
    expect(creditLine(undefined)).toBe('');
    expect(creditLine({ copyright: 'C' })).toBe('C');
  });
});

describe('3.3.0 LRCLIB adapter facts that are testable offline', () => {
  it('identifies itself with the current product version', async () => {
    const m = mock(() => json([]));
    const seen: string[] = [];
    const f: FetchLike = async (url, init) => (seen.push(init.headers['User-Agent']), m.f(url, init));
    await createLrclibProvider(LRCLIB_ON, { fetchImpl: f, sleep: noSleep }).search({ title: 'x' }, sig());
    expect(seen[0]).toMatch(/^NOCTURNE\/6\.1\.0 /);
  });
});
