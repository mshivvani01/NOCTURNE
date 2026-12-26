import { describe, expect, it } from 'vitest';
import { createRemoteProviders } from '../../electron/lyrics/providers';
import { createLrclibProvider } from '../../electron/lyrics/providers/lrclibProvider';
import { createMusixmatchProvider } from '../../electron/lyrics/providers/musixmatchProvider';
import { getJson, parseRetryAfter, RequestGate } from '../../electron/lyrics/providers/http';
import type { FetchLike } from '../../electron/lyrics/providers/http';
import { readConfig, dormantReason } from '../../electron/lyrics/providers/providerConfig';
import { LyricsService } from '../../electron/lyrics/lyricsService';
import { sanitizeProviders } from '../../electron/lyrics/lyricsProtocol';
import { RemoteProviderError } from '../../electron/lyrics/remoteProvider';
import { matchTrack } from '../services/lyrics/trackMatcher';
import { buildFromLrc, buildFromPlainText } from '../services/timeline/lyricsToTimeline';

const LRCLIB_ON = { NOCTURNE_LRCLIB_ENABLED: '1', NOCTURNE_LRCLIB_AUTH_REF: 'email from maintainers 2026-01-01' };
const MXM_ON = { NOCTURNE_MUSIXMATCH_ENABLED: '1', NOCTURNE_MUSIXMATCH_AUTH_REF: 'agreement #1234', NOCTURNE_MUSIXMATCH_API_KEY: 'SECRETKEY123' };
const sig = (): AbortSignal => new AbortController().signal;
const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Response => new Response(JSON.stringify(body), { status, headers });
const noSleep = async (): Promise<void> => undefined;

function mock(handler: (url: string) => Response | Promise<Response>): { f: FetchLike; urls: string[] } {
  const urls: string[] = [];
  return { urls, f: async (url) => (urls.push(url), handler(url)) };
}

describe('1.8 provider registration and the authorization gate', () => {
  it('registers Musixmatch (dormant) then LRCLIB (enabled by default unless NOCTURNE_LRCLIB_ENABLED=0)', () => {
    const list = createRemoteProviders({});
    expect(list.map((p) => p.id)).toEqual(['musixmatch', 'lrclib']);
    expect(list.map((p) => p.isConfigured())).toEqual([false, true]);
    expect(list.map((p) => p.dormantReason?.())).toEqual(['disabled', null]);
  });
  it('Musixmatch enable switch alone is not enough: a written-authorization reference is required', () => {
    const p = createMusixmatchProvider({ NOCTURNE_MUSIXMATCH_ENABLED: '1' });
    expect(p.isConfigured()).toBe(false);
    expect(p.dormantReason()).toBe('permission-required');
    expect(createMusixmatchProvider({ NOCTURNE_MUSIXMATCH_ENABLED: '1', NOCTURNE_MUSIXMATCH_AUTH_REF: 'short' }).dormantReason()).toBe('permission-required');
  });
  it('Musixmatch reference without the enable switch stays disabled; only exactly "1" enables', () => {
    expect(createMusixmatchProvider({ NOCTURNE_MUSIXMATCH_AUTH_REF: 'long enough ref' }).dormantReason()).toBe('disabled');
    expect(createMusixmatchProvider({ ...MXM_ON, NOCTURNE_MUSIXMATCH_ENABLED: 'true' }).dormantReason()).toBe('disabled');
    expect(createLrclibProvider({ NOCTURNE_LRCLIB_ENABLED: '0' }).dormantReason()).toBe('disabled');
    expect(createLrclibProvider(LRCLIB_ON).isConfigured()).toBe(true);
  });
  it('Musixmatch additionally needs an API key (missing credentials)', () => {
    const { NOCTURNE_MUSIXMATCH_API_KEY: _k, ...noKey } = MXM_ON;
    void _k;
    expect(createMusixmatchProvider(noKey).dormantReason()).toBe('credentials-required');
    expect(createMusixmatchProvider(MXM_ON).isConfigured()).toBe(true);
  });
  it('config reading strips control characters and bounds length', () => {
    const c = readConfig({ NOCTURNE_LRCLIB_ENABLED: '1', NOCTURNE_LRCLIB_AUTH_REF: 'ab\u0000cdefghij' + 'x'.repeat(500) }, 'LRCLIB');
    expect(c.authorizationRef).not.toContain('\u0000');
    expect(c.authorizationRef!.length).toBeLessThanOrEqual(300);
    expect(dormantReason(c, false)).toBeNull();
  });
  it('a dormant provider refuses to run even if called directly (invalid configuration)', async () => {
    await expect(createLrclibProvider({ NOCTURNE_LRCLIB_ENABLED: '0' }).search({ title: 'x' }, sig())).rejects.toMatchObject({ code: 'unauthorized' });
    await expect(createMusixmatchProvider({}).load('1', sig())).rejects.toMatchObject({ code: 'unauthorized' });
  });
  it('the service never queries dormant providers and reports "no-provider"; Settings gets the reason', async () => {
    const m = mock(() => json([]));
    const svc = new LyricsService(createRemoteProviders({ NOCTURNE_LRCLIB_ENABLED: '0' }));
    expect(await svc.search({ requestId: 'a', title: 'Song' })).toEqual({ status: 'no-provider' });
    expect(m.urls).toEqual([]);
    expect(svc.listProviders().map((p) => [p.id, p.state, p.configured])).toEqual([
      ['musixmatch', 'disabled', false],
      ['lrclib', 'disabled', false],
    ]);
  });
  it('disabled-by-user providers receive no query', async () => {
    const m = mock(() => json([]));
    const svc = new LyricsService([createLrclibProvider(LRCLIB_ON, { fetchImpl: m.f, sleep: noSleep })]);
    expect(await svc.search({ requestId: 'a', title: 'Song', disabled: ['lrclib'] })).toEqual({ status: 'no-provider' });
    expect(m.urls).toEqual([]);
  });
  it('status sanitising keeps a known state, falls back for junk and never includes extra fields', () => {
    const base = { id: 'lrclib', displayName: 'X', authorization: 'authorized', configured: false, dataTransmitted: '', synced: true, wordTimestamps: false, priority: 1, cachePolicy: {}, apiKey: 'LEAK' };
    const [a] = sanitizeProviders([{ ...base, state: 'permission-required' }]);
    const [b] = sanitizeProviders([{ ...base, state: '<script>' }]);
    expect(a.state).toBe('permission-required');
    expect(b.state).toBe('not-configured');
    expect(JSON.stringify([a, b])).not.toContain('LEAK');
  });
});

describe('LRCLIB adapter responses', () => {
  const hit = (o: Record<string, unknown> = {}) => ({ id: 11, trackName: 'Song', artistName: 'Artist', albumName: 'Album', duration: 200.4, plainLyrics: 'la la', syncedLyrics: '[00:01.00] la la', ...o });
  it('maps valid search results to metadata only (lyric text dropped) and sends only title/artist/album', async () => {
    const m = mock((u) => (u.includes('/api/get?') ? json({ message: 'Not found' }, 404) : json([hit(), hit({ id: 12, syncedLyrics: null }), hit({ id: 13, instrumental: true })])));
    const p = createLrclibProvider(LRCLIB_ON, { fetchImpl: m.f, sleep: noSleep });
    const r = await p.search({ title: 'Song', artist: 'Artist', album: 'Album', durationMs: 200000 }, sig());
    expect(r).toEqual([
      { providerId: 'lrclib', id: '11', title: 'Song', artist: 'Artist', album: 'Album', durationMs: 200400, synced: true },
      { providerId: 'lrclib', id: '12', title: 'Song', artist: 'Artist', album: 'Album', durationMs: 200400, synced: false },
      { providerId: 'lrclib', id: '13', title: 'Song', artist: 'Artist', album: 'Album', durationMs: 200400, synced: false, instrumental: true },
    ]);
    expect(JSON.stringify(r)).not.toContain('la la');
    const u = new URL(m.urls[0]);
    expect([...u.searchParams.keys()].sort()).toEqual(['album_name', 'artist_name', 'duration', 'track_name']);
    expect(u.hostname).toBe('lrclib.net');
  });
  it('rejects malformed search payloads and skips malformed entries', async () => {
    const bad = createLrclibProvider(LRCLIB_ON, { fetchImpl: mock(() => json({ not: 'an array' })).f, sleep: noSleep });
    await expect(bad.search({ title: 'bad-shape' }, sig())).rejects.toMatchObject({ code: 'error' });
    const junk = createLrclibProvider(LRCLIB_ON, { fetchImpl: mock(() => json([null, 5, 'x', { id: 'a' }, { id: -1, trackName: 'T', plainLyrics: 'x' }, hit({ id: 99 })])).f, sleep: noSleep });
    expect((await junk.search({ title: 'junk-entries' }, sig())).map((c) => c.id)).toEqual(['99']);
  });
  it('load prefers synced LRC, falls back to plain text, rejects bad ids', async () => {
    const m = mock((u) => json(u.endsWith('/21') ? hit({ id: 21, syncedLyrics: '' }) : hit()));
    const p = createLrclibProvider(LRCLIB_ON, { fetchImpl: m.f, sleep: noSleep });
    expect(await p.load('11', sig())).toMatchObject({ kind: 'lrc', text: '[00:01.00] la la' });
    expect(await p.load('21', sig())).toMatchObject({ kind: 'txt', text: 'la la' });
    await expect(p.load('../etc', sig())).rejects.toMatchObject({ code: 'error' });
    expect(m.urls.every((u) => u.startsWith('https://lrclib.net/api/get/'))).toBe(true);
  });
  it('404 means "no lyrics", not an error', async () => {
    const p = createLrclibProvider(LRCLIB_ON, { fetchImpl: mock(() => new Response('', { status: 404 })).f, sleep: noSleep });
    expect(await p.load('404', sig())).toBeNull();
  });
});

describe('Musixmatch adapter responses', () => {
  const env = (code: number, body: unknown = {}) => ({ message: { header: { status_code: code }, body } });
  it('maps track.search and keeps the API key out of every result and error', async () => {
    const m = mock(() => json(env(200, { track_list: [{ track: { track_id: 5, track_name: 'Song', artist_name: 'Artist', album_name: 'Alb', track_length: 201, has_subtitles: 1 } }, { track: { track_id: 'x' } }] })));
    const p = createMusixmatchProvider(MXM_ON, { fetchImpl: m.f, sleep: noSleep });
    const r = await p.search({ title: 'Song', artist: 'Artist' }, sig());
    expect(r).toEqual([{ providerId: 'musixmatch', id: '5', title: 'Song', artist: 'Artist', album: 'Alb', durationMs: 201000, synced: true }]);
    expect(JSON.stringify(r)).not.toContain('SECRETKEY123');
    const err = await createMusixmatchProvider(MXM_ON, { fetchImpl: mock(() => json(env(401))).f, sleep: noSleep }).search({ title: 'x' }, sig()).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(RemoteProviderError);
    expect(String((err as Error).message) + JSON.stringify(err)).not.toContain('SECRETKEY123');
  });
  it('maps envelope status codes: 401 unauthorized, 402 rate-limited, 404 none, junk error', async () => {
    const run = (code: number) => createMusixmatchProvider(MXM_ON, { fetchImpl: mock(() => json(env(code))).f, sleep: noSleep }).search({ title: `t${code}` }, sig());
    await expect(run(401)).rejects.toMatchObject({ code: 'unauthorized' });
    await expect(run(402)).rejects.toMatchObject({ code: 'rate-limited' });
    expect(await run(404)).toEqual([]);
    await expect(createMusixmatchProvider(MXM_ON, { fetchImpl: mock(() => json({ nope: 1 })).f, sleep: noSleep }).search({ title: 'junk-env' }, sig())).rejects.toMatchObject({ code: 'error' });
  });
  it('load: synced subtitle -> lrc; free-tier preview text is refused, never shown as full lyrics', async () => {
    const ok = createMusixmatchProvider(MXM_ON, { fetchImpl: mock(() => json(env(200, { subtitle: { subtitle_body: '[00:01.00] hello' } }))).f, sleep: noSleep });
    expect(await ok.load('7', sig())).toEqual({ kind: 'lrc', text: '[00:01.00] hello' });
    const preview = createMusixmatchProvider(MXM_ON, {
      fetchImpl: mock((u) => json(u.includes('subtitle') ? env(404) : env(200, { lyrics: { lyrics_body: 'first line\n\n...\n\n******* This Lyrics is NOT for Commercial use *******' } }))).f,
      sleep: noSleep,
    });
    expect(await preview.load('8', sig())).toBeNull();
  });
});

describe('HTTP layer safety', () => {
  const base = { allowedHost: 'lrclib.net', userAgent: 'T', signal: sig() };
  it('refuses non-https, wrong host, credentials-in-URL and custom ports without making a request', async () => {
    const m = mock(() => json({}));
    for (const u of ['http://lrclib.net/a', 'https://evil.example/a', 'https://user:pw@lrclib.net/a', 'https://lrclib.net:8443/a', 'not a url']) {
      await expect(getJson(u, { ...base, fetchImpl: m.f })).rejects.toMatchObject({ code: 'error' });
    }
    expect(m.urls).toEqual([]);
  });
  it('requests use redirect:error, no credentials, GET only', async () => {
    let init: Parameters<FetchLike>[1] | undefined;
    await getJson('https://lrclib.net/api/init-check', { ...base, fetchImpl: async (_u, i) => ((init = i), json({})) });
    expect(init).toMatchObject({ redirect: 'error', credentials: 'omit', method: 'GET' });
  });
  it('maps statuses: 401/403 unauthorized, 429 rate-limited with Retry-After, 5xx unavailable, 400 error', async () => {
    const run = (s: number, h: Record<string, string> = {}) => getJson(`https://lrclib.net/api/s${s}`, { ...base, fetchImpl: async () => new Response('', { status: s, headers: h }) });
    await expect(run(401)).rejects.toMatchObject({ code: 'unauthorized' });
    await expect(run(403)).rejects.toMatchObject({ code: 'unauthorized' });
    await expect(run(429, { 'retry-after': '7' })).rejects.toMatchObject({ code: 'rate-limited', retryAfterMs: 7000 });
    await expect(run(503)).rejects.toMatchObject({ code: 'unavailable' });
    await expect(run(400)).rejects.toMatchObject({ code: 'error' });
    expect(parseRetryAfter('99999')).toBe(3_600_000);
    expect(parseRetryAfter('junk')).toBeUndefined();
  });
  it('enforces the response size cap (declared and streamed) and rejects non-JSON bodies', async () => {
    const big = 'x'.repeat(2000);
    await expect(getJson('https://lrclib.net/api/big1', { ...base, maxBytes: 1000, fetchImpl: async () => new Response(JSON.stringify(big), { headers: { 'content-length': '2002' } }) })).rejects.toMatchObject({ code: 'error' });
    await expect(getJson('https://lrclib.net/api/big2', { ...base, maxBytes: 1000, fetchImpl: async () => new Response(JSON.stringify(big)) })).rejects.toMatchObject({ code: 'error' });
    await expect(getJson('https://lrclib.net/api/html', { ...base, fetchImpl: async () => new Response('<html>') })).rejects.toMatchObject({ code: 'error' });
  });
  it('identical in-flight requests share one network call (duplicate prevention)', async () => {
    let calls = 0;
    let release: () => void = () => undefined;
    const gateP = new Promise<void>((r) => (release = r));
    const f: FetchLike = async () => (calls++, await gateP, json({ ok: 1 }));
    const a = getJson('https://lrclib.net/api/dup', { ...base, fetchImpl: f });
    const b = getJson('https://lrclib.net/api/dup', { ...base, fetchImpl: f });
    release();
    expect(await a).toEqual(await b);
    expect(calls).toBe(1);
  });
  it('network failure maps to unavailable; an aborted signal maps to timeout', async () => {
    await expect(getJson('https://lrclib.net/api/neterr', { ...base, fetchImpl: async () => Promise.reject(new TypeError('fetch failed')) })).rejects.toMatchObject({ code: 'unavailable' });
    const c = new AbortController();
    c.abort();
    await expect(getJson('https://lrclib.net/api/aborted', { ...base, signal: c.signal, fetchImpl: async () => Promise.reject(new Error('aborted')) })).rejects.toMatchObject({ code: 'timeout' });
  });
});

describe('rate limiting, timeout and cancellation', () => {
  it('RequestGate spaces requests, then fails fast with rate-limited instead of queueing without bound', async () => {
    let t = 0;
    const slept: number[] = [];
    const g = new RequestGate(1000, 1500, () => t, async (ms) => void slept.push(ms));
    await g.acquire(sig());
    await g.acquire(sig());
    expect(slept).toEqual([1000]);
    await expect(g.acquire(sig())).rejects.toMatchObject({ code: 'rate-limited' }); // wait would be 2000 > 1500
    t = 5000;
    await expect(g.acquire(sig())).resolves.toBeUndefined();
  });
  it('a hanging provider is cut off by the service timeout', async () => {
    const hang: FetchLike = (_u, init) => new Promise((_r, rej) => init.signal.addEventListener('abort', () => rej(new Error('abort'))));
    const svc = new LyricsService([createLrclibProvider(LRCLIB_ON, { fetchImpl: hang, sleep: noSleep })], { timeoutMs: 30 });
    expect(await svc.search({ requestId: 'a', title: 'hang-title' })).toMatchObject({ status: 'timeout' });
  });
  it('cancelling a request aborts the in-flight network call', async () => {
    let aborted = false;
    const hang: FetchLike = (_u, init) => new Promise((_r, rej) => init.signal.addEventListener('abort', () => ((aborted = true), rej(new Error('abort')))));
    const svc = new LyricsService([createLrclibProvider(LRCLIB_ON, { fetchImpl: hang, sleep: noSleep })], { timeoutMs: 5000 });
    const p = svc.search({ requestId: 'cx', title: 'cancel-title' });
    await new Promise((r) => setTimeout(r, 20));
    svc.cancel('cx');
    expect(await p).toEqual({ status: 'error' });
    expect(aborted).toBe(true);
  });
  it('an HTTP 429 puts the provider on cool-down so the next call does not hit the network', async () => {
    const m = mock(() => new Response('', { status: 429, headers: { 'retry-after': '30' } }));
    const svc = new LyricsService([createLrclibProvider(LRCLIB_ON, { fetchImpl: m.f, sleep: noSleep })]);
    expect(await svc.search({ requestId: 'a', title: 'rl-one' })).toMatchObject({ status: 'rate-limited' });
    expect(await svc.search({ requestId: 'b', title: 'rl-two' })).toMatchObject({ status: 'rate-limited' });
    expect(m.urls.length).toBe(1);
  });
});

describe('end to end: provider -> matching -> timing labels', () => {
  const entries = [
    { id: 1, trackName: 'Song', artistName: 'Artist', albumName: 'A', duration: 200, plainLyrics: 'x', syncedLyrics: '[00:01.00] a' },
    { id: 2, trackName: 'Song (Live)', artistName: 'Artist', albumName: 'A', duration: 260, plainLyrics: 'x', syncedLyrics: '[00:01.00] a' },
    { id: 3, trackName: 'Song - Remix', artistName: 'Artist', albumName: 'B', duration: 200, plainLyrics: 'x', syncedLyrics: '[00:01.00] a' },
  ];
  it('wrong-version candidates (live, remix) are rejected; the studio version auto-matches', async () => {
    const svc = new LyricsService([createLrclibProvider(LRCLIB_ON, { fetchImpl: mock(() => json(entries)).f, sleep: noSleep })]);
    const res = await svc.search({ requestId: 'a', title: 'Song', artist: 'Artist', durationMs: 200000 });
    expect(res.status).toBe('results');
    if (res.status !== 'results') return;
    const m = matchTrack({ title: 'Song', artist: 'Artist', durationMs: 200000 }, res.candidates.map((c) => ({ id: c.id, meta: { title: c.title, artist: c.artist, album: c.album, durationMs: c.durationMs } })));
    expect(m.status).toBe('match');
    if (m.status === 'match') expect(m.best.item.id).toBe('1');
  });
  it('only a live version available => never auto-attached (user must choose)', () => {
    const m = matchTrack({ title: 'Song', artist: 'Artist', durationMs: 200000 }, [{ id: '2', meta: { title: 'Song (Live)', artist: 'Artist', durationMs: 260000 } }]);
    expect(m.status).not.toBe('match');
  });
  it('provider LRC is line-estimated, enhanced LRC is word-exact, TXT is unsynchronized (never faked as exact)', () => {
    expect(buildFromLrc('[00:01.00] hello world\n[00:03.00] again\n[00:05.00] end').timingMode).toBe('line-estimated');
    expect(buildFromLrc('[00:01.00] <00:01.00> hello <00:01.50> world\n[00:03.00] <00:03.00> again').timingMode).toBe('word-exact');
    expect(buildFromPlainText('hello world\nagain').timingMode).toBe('unsynchronized');
  });
});
