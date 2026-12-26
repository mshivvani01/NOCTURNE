import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CHANNEL_LYRICS_CANCEL,
  CHANNEL_LYRICS_LOAD,
  CHANNEL_LYRICS_PROVIDERS,
  CHANNEL_LYRICS_SEARCH,
  PRODUCTION_CSP,
} from '../../electron/security';
import { LyricsService } from '../../electron/lyrics/lyricsService';
import {
  parseCancelRequest,
  parseLoadRequest,
  parseSearchRequest,
  sanitizeLoadResponse,
  sanitizeProviders,
  sanitizeSearchResponse,
} from '../../electron/lyrics/lyricsProtocol';
import { createRemoteProviders } from '../../electron/lyrics/providers';
import { RemoteProviderError } from '../../electron/lyrics/remoteProvider';
import type { RemoteLyricsProvider, SafeQuery } from '../../electron/lyrics/remoteProvider';
import { IpcRemoteProvider } from '../providers/lyrics/ipcRemoteProvider';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

function fake(over: Partial<RemoteLyricsProvider> = {}): RemoteLyricsProvider & { queries: SafeQuery[] } {
  const queries: SafeQuery[] = [];
  return {
    id: 'fake', displayName: 'Fake', authorization: 'licensed', dataTransmitted: 'title, artist, album, duration', synced: true, wordTimestamps: false, priority: 10,
    isConfigured: () => true,
    async search(q) { queries.push(q); return [{ providerId: 'ignored', id: 'x1', title: q.title, artist: q.artist, synced: true }]; },
    async load() { return { kind: 'lrc', text: '[00:01.00]hello' }; },
    queries,
    ...over,
  };
}
const req = { requestId: 'r1', title: 'Song', artist: 'Artist' };

describe('development-only provider registry', () => {
  it('Historical adapter: registers Musixmatch (dormant) and LRCLIB (open anonymous access enabled by default)', () => {
    const list = createRemoteProviders({});
    expect(list.map((p) => p.id)).toEqual(['musixmatch', 'lrclib']);
    expect(list.map((p) => p.isConfigured())).toEqual([false, true]);
  });
  it('with no provider the service says "no-provider", never fabricated results', async () => {
    const svc = new LyricsService([]);
    expect(await svc.search({ requestId: 'a', title: 'Song' })).toEqual({ status: 'no-provider' });
    expect(await svc.load({ requestId: 'b', providerId: 'x', id: '1' })).toEqual({ status: 'none' });
    expect(svc.listProviders()).toEqual([]);
  });
  it('an unconfigured provider (missing credentials) is not queried', async () => {
    const p = fake({ isConfigured: () => false });
    expect(await new LyricsService([p]).search(req)).toEqual({ status: 'no-provider' });
    expect(p.queries).toHaveLength(0);
  });
});

describe('IPC request validation', () => {
  it('accepts a well-formed search and strips control characters', () => {
    expect(parseSearchRequest([{ requestId: 'abc-1', title: ' So\u0000ng\n', artist: 'A', durationMs: 1234.4 }])).toEqual({ requestId: 'abc-1', title: 'So ng', artist: 'A', durationMs: 1234 });
  });
  it('rejects wrong arity, non-objects, arrays, unknown keys and prototype tricks', () => {
    expect(parseSearchRequest([])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T' }, 'extra'])).toBeNull();
    expect(parseSearchRequest(['str'])).toBeNull();
    expect(parseSearchRequest([[]])).toBeNull();
    expect(parseSearchRequest([null])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T', url: 'http://evil' }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T', apiKey: 'k' }])).toBeNull();
    expect(parseSearchRequest([Object.create({ title: 'T', requestId: 'a' })])).toBeNull();
    class X { requestId = 'a'; title = 'T'; }
    expect(parseSearchRequest([new X()])).toBeNull();
  });
  it('rejects bad ids, empty titles, bad durations and non-string fields', () => {
    expect(parseSearchRequest([{ requestId: '../x', title: 'T' }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a'.repeat(65), title: 'T' }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: '   ' }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 5 }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T', artist: 5 }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T', durationMs: -1 }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T', durationMs: Infinity }])).toBeNull();
    expect(parseSearchRequest([{ requestId: 'a', title: 'T', disabled: ['Bad Id!'] }])).toBeNull();
  });
  it('caps field length', () => {
    expect(parseSearchRequest([{ requestId: 'a', title: 'x'.repeat(5000) }])?.title).toHaveLength(300);
  });
  it('validates load and cancel requests', () => {
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'fake', id: 'x1' }])).toEqual({ requestId: 'a', providerId: 'fake', id: 'x1' });
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'FAKE', id: 'x1' }])).toBeNull();
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'fake', id: '' }])).toBeNull();
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'fake', id: 'x\u0000' }])).toBeNull();
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'fake', id: 'x'.repeat(201) }])).toBeNull();
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'fake', id: 'ok' }, 1])).toBeNull();
    // the control-character check keeps no state between calls
    expect(parseLoadRequest([{ requestId: 'a', providerId: 'fake', id: 'ok' }])).not.toBeNull();
    expect(parseCancelRequest([{ requestId: 'a' }])).toEqual({ requestId: 'a' });
    expect(parseCancelRequest(['a'])).toBeNull();
    expect(parseCancelRequest([{ requestId: 'a', x: 1 }])).toBeNull();
  });
  it('reply sanitisers rebuild shapes and collapse anything odd to an error', () => {
    expect(sanitizeSearchResponse(null)).toEqual({ status: 'error' });
    expect(sanitizeSearchResponse({ status: 'weird' })).toEqual({ status: 'error' });
    expect(sanitizeSearchResponse({ status: 'rate-limited', retryAfterMs: 5000, extra: 1 })).toEqual({ status: 'rate-limited', retryAfterMs: 5000 });
    expect(sanitizeSearchResponse({ status: 'results', candidates: [{ providerId: 'fake', id: '1', title: 'T', evil: 'x', synced: 1 }, { id: 2 }] })).toEqual({ status: 'results', candidates: [{ providerId: 'fake', id: '1', title: 'T', synced: false }] });
    expect(sanitizeLoadResponse({ status: 'lyrics', providerId: 'fake', id: '1', kind: 'html', text: 'x' })).toEqual({ status: 'error' });
    expect(sanitizeLoadResponse({ status: 'lyrics', providerId: 'fake', id: '1', kind: 'lrc', text: 'x'.repeat(300 * 1024) })).toEqual({ status: 'error' });
    expect(sanitizeLoadResponse({ status: 'lyrics', providerId: 'fake', id: '1', kind: 'txt', text: 'hi', attribution: 'Lyrics by Z' })).toMatchObject({ status: 'lyrics', attribution: 'Lyrics by Z' });
    expect(sanitizeProviders('x')).toEqual([]);
    expect(sanitizeProviders([{ id: 'ok', displayName: 'P', authorization: 'scraped' }])).toEqual([]);
  });
});

describe('LyricsService', () => {
  it('sends only title/artist/album/duration to a provider', async () => {
    const p = fake();
    await new LyricsService([p]).search({ requestId: 'a', title: 'T', artist: 'A', album: 'B', durationMs: 1000, disabled: [] });
    expect(Object.keys(p.queries[0]).sort()).toEqual(['album', 'artist', 'durationMs', 'title']);
  });
  it('stamps the provider id itself (a provider cannot impersonate another)', async () => {
    const r = await new LyricsService([fake()]).search(req);
    expect(r).toMatchObject({ status: 'results', candidates: [{ providerId: 'fake', id: 'x1' }] });
  });
  it('maps provider failures to explicit states', async () => {
    for (const code of ['unavailable', 'unauthorized', 'timeout', 'rate-limited'] as const) {
      const p = fake({ search: async () => { throw new RemoteProviderError(code, 1234); } });
      expect(await new LyricsService([p]).search(req)).toMatchObject({ status: code });
    }
    const boom = fake({ search: async () => { throw new Error('secret internal detail'); } });
    expect(await new LyricsService([boom]).search(req)).toEqual({ status: 'error' }); // no internal details leak
  });
  it('times out a provider that never answers and aborts its request', async () => {
    let aborted = false;
    const p = fake({ search: (_q, s) => new Promise((_, rej) => { s.addEventListener('abort', () => { aborted = true; rej(new Error('aborted')); }); }) });
    expect(await new LyricsService([p], { timeoutMs: 20 }).search(req)).toEqual({ status: 'timeout', retryAfterMs: undefined });
    expect(aborted).toBe(true);
  });
  it('cancel() aborts an in-flight request', async () => {
    let aborted = false;
    const p = fake({ search: (_q, s) => new Promise((_, rej) => { s.addEventListener('abort', () => { aborted = true; rej(new Error('x')); }); }) });
    const svc = new LyricsService([p], { timeoutMs: 5000 });
    const pending = svc.search(req);
    await new Promise((r) => setTimeout(r, 0));
    svc.cancel('r1');
    expect(await pending).toEqual({ status: 'error' });
    expect(aborted).toBe(true);
  });
  it('a rate-limited provider is left alone until its cool-down ends', async () => {
    let t = 0;
    let calls = 0;
    const p = fake({ search: async () => { calls++; throw new RemoteProviderError('rate-limited', 10_000); } });
    const svc = new LyricsService([p], { now: () => t });
    await svc.search(req);
    t = 5000;
    const second = await svc.search({ ...req, requestId: 'r2' });
    expect(second).toMatchObject({ status: 'rate-limited' });
    expect(calls).toBe(1);
    t = 10_001;
    await svc.search({ ...req, requestId: 'r3' });
    expect(calls).toBe(2);
  });
  it('a global call budget stops runaway lookups', async () => {
    const p = fake();
    const svc = new LyricsService([p], { maxCallsPerWindow: 3, windowMs: 10_000, now: () => 0 });
    const out = [];
    for (let i = 0; i < 5; i++) out.push((await svc.search({ ...req, requestId: `q${i}` })).status);
    expect(out.slice(0, 3)).toEqual(['results', 'results', 'results']);
    expect(out[3]).toBe('rate-limited');
    expect(p.queries).toHaveLength(3);
  });
  it('providers the user disabled never receive the query', async () => {
    const p = fake();
    expect(await new LyricsService([p]).search({ ...req, disabled: ['fake'] })).toEqual({ status: 'no-provider' });
    expect(p.queries).toHaveLength(0);
  });
  it('load returns text with attribution, and refuses oversized text', async () => {
    const svc = new LyricsService([fake({ attribution: 'Lyrics by Fake' })]);
    expect(await svc.load({ requestId: 'l', providerId: 'fake', id: 'x1' })).toMatchObject({ status: 'lyrics', kind: 'lrc', attribution: 'Lyrics by Fake' });
    const big = new LyricsService([fake({ load: async () => ({ kind: 'txt', text: 'x'.repeat(300 * 1024) }) })]);
    expect(await big.load({ requestId: 'l', providerId: 'fake', id: 'x1' })).toEqual({ status: 'none' });
  });
  it('default cache policy of a provider is "never store lyric text"', () => {
    expect(new LyricsService([fake()]).listProviders()[0].cachePolicy.textTtlMs).toBe(0);
  });
});

describe('renderer adapter (IPC) end to end with a fake bridge', () => {
  const bridge = (service: LyricsService) => ({
    getLyricsProviders: async () => service.listProviders(),
    searchLyrics: async (r: unknown) => sanitizeSearchResponse(await service.search(parseSearchRequest([r])!)),
    loadLyrics: async (r: unknown) => sanitizeLoadResponse(await service.load(parseLoadRequest([r])!)),
    cancelLyrics: (id: string) => service.cancel(id),
  });
  it('is "not-configured" when the build has no provider', async () => {
    const p = new IpcRemoteProvider(bridge(new LyricsService([])) as never);
    expect(await p.availability()).toBe('not-configured');
    expect((await new LyricsResolver([p]).resolve({ title: 'T', artist: 'A' })).status).toBe('not-configured'); // 3.2.0: not "missing"
  });
  it('finds and loads lyrics through the validated bridge', async () => {
    const p = new IpcRemoteProvider(bridge(new LyricsService([fake()])) as never);
    const r = await new LyricsResolver([p]).resolve({ title: 'Song', artist: 'Artist' });
    expect(r.status).toBe('ready');
  });
  it('the main-process "disabled" list is passed along for switched-off providers', async () => {
    const f = fake();
    const p = new IpcRemoteProvider(bridge(new LyricsService([f])) as never, () => ['fake']);
    expect(await p.availability()).toBe('disabled');
    expect(f.queries).toHaveLength(0);
  });
  it('maps main-process failures to provider errors the resolver can classify', async () => {
    const f = fake({ search: async () => { throw new RemoteProviderError('rate-limited', 3000); } });
    const p = new IpcRemoteProvider(bridge(new LyricsService([f])) as never);
    expect(await new LyricsResolver([p]).resolve({ title: 'Song', artist: 'Artist' })).toMatchObject({ status: 'unavailable', failure: { code: 'rate-limited', retryAfterMs: 3000 } });
  });
  it('a wrong-artist result from a provider is never auto-applied', async () => {
    const f = fake({ search: async () => [{ providerId: 'x', id: '9', title: 'Song', artist: 'Totally Different', synced: true }] });
    const p = new IpcRemoteProvider(bridge(new LyricsService([f])) as never);
    expect((await new LyricsResolver([p]).resolve({ title: 'Song', artist: 'Artist' })).status).toBe('missing');
  });
});

describe('1.7 security invariants', () => {
  const main = read('electron/main.ts');
  const preload = read('electron/preload.ts');
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((f) => {
      const p = join(dir, f);
      return statSync(p).isDirectory() ? (f === '__tests__' ? [] : walk(p)) : /\.(ts|tsx)$/.test(f) ? [p] : [];
    });
  const rootDir = new URL('../../', import.meta.url).pathname;
  const rendererFiles = walk(join(rootDir, 'src'));

  it('the renderer still cannot reach the network (CSP + request filter unchanged)', () => {
    expect(PRODUCTION_CSP).toContain("connect-src 'none'");
    expect(read('electron/security.ts')).toMatch(/isAllowedRequestUrl/);
    expect(main).toMatch(/isAllowedRequestUrl\(details\.url, DEV_URL\)/);
  });
  it('no renderer or preload code performs network I/O', () => {
    for (const f of [...rendererFiles, join(rootDir, 'electron/preload.ts')]) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/\bfetch\s*\(|XMLHttpRequest|new WebSocket|EventSource|navigator\.sendBeacon|https?:\/\/(?!www\.w3\.org)/);
    }
  });
  it('no API keys, tokens or secrets exist in renderer or preload sources', () => {
    for (const f of [...rendererFiles, join(rootDir, 'electron/preload.ts')]) {
      const src = readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/api[_-]?key\s*[:=]\s*['"`]\w|secret\s*[:=]\s*['"`]\w|bearer\s+\w{8,}|sk-[A-Za-z0-9]{10,}/i);
      expect(src, f).not.toMatch(/process\.env/);
    }
    expect(JSON.stringify(read('vite.config.ts'))).not.toMatch(/define:|loadEnv|VITE_.*KEY/);
  });
  it('lyrics channels are literal in preload and defined once in security.ts', () => {
    const sec = read('electron/security.ts');
    for (const [name, ch] of [['CHANNEL_LYRICS_PROVIDERS', CHANNEL_LYRICS_PROVIDERS], ['CHANNEL_LYRICS_SEARCH', CHANNEL_LYRICS_SEARCH], ['CHANNEL_LYRICS_LOAD', CHANNEL_LYRICS_LOAD], ['CHANNEL_LYRICS_CANCEL', CHANNEL_LYRICS_CANCEL]]) {
      expect(preload).toContain(`'${ch}'`);
      expect(sec).toContain(`${name} = '${ch}'`);
      expect(main).toContain(name);
    }
  });
  it('lyrics channels check the sender before doing any work, then parse strictly', () => {
    for (const [ch, parser] of [['CHANNEL_LYRICS_SEARCH', 'parseSearchRequest'], ['CHANNEL_LYRICS_LOAD', 'parseLoadRequest'], ['CHANNEL_LYRICS_CANCEL', 'parseCancelRequest']]) {
      const block = new RegExp(`ipcMain\\.(?:on|handle)\\(${ch}[\\s\\S]*?\\n  \\}\\);`).exec(main)?.[0] ?? '';
      expect(block, ch).toContain(`${parser}(args)`);
      expect(block, ch).toContain('isTrustedSender(event)');
      expect(block).not.toMatch(/\(\.\.\.args\)|args\[\d/);
    }
    expect(preload.match(/ipcRenderer\.(send|invoke|on)\((?!')/g)).toBeNull();
  });
  it('main never forwards the raw event or an unsanitised provider reply to the renderer', () => {
    expect(main).toMatch(/sanitizeSearchResponse\(await lyricsService\.search\(req\)\)/);
    expect(main).toMatch(/sanitizeLoadResponse\(await lyricsService\.load\(req\)\)/);
    expect(main).toMatch(/sanitizeProviders\(lyricsService\.listProviders\(\)\)/);
  });
  it('only the lyrics provider modules may open connections in the main process', () => {
    for (const f of walk(join(rootDir, 'electron')).filter((x) => !x.includes('/lyrics/providers'))) {
      expect(readFileSync(f, 'utf8'), f).not.toMatch(/\bfetch\s*\(|net\.request|https?\.request|new WebSocket|require\('https?'\)|from 'node:https?'/);
    }
  });
  it('keeps every Electron security setting and fuse', () => {
    expect(main).toMatch(/contextIsolation:\s*true/);
    expect(main).toMatch(/nodeIntegration:\s*false/);
    expect(main).toMatch(/sandbox:\s*true/);
    expect(main).toMatch(/webSecurity:\s*true/);
    expect(main).not.toMatch(/telemetry|analytics|crashReporter\.start/i);
    expect(JSON.parse(read('package.json')).build.electronFuses).toEqual({ runAsNode: false, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false, onlyLoadAppFromAsar: true });
  });
});
