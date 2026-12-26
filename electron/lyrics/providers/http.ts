import { RemoteProviderError } from '../remoteProvider';

/**
 * The ONLY place in NOCTURNE that opens a network connection (main process). Hardened on purpose:
 * https only, exact host allow-list per call, no redirects, no cookies/credentials, response size cap,
 * strict JSON, in-flight de-duplication and a per-provider request gate. Errors never contain the URL
 * (Musixmatch carries its API key in the query string) - only a RemoteProviderError code.
 */
export const MAX_RESPONSE_BYTES = 512 * 1024;

export type FetchLike = (url: string, init: { signal: AbortSignal; headers: Record<string, string>; redirect: 'error'; credentials: 'omit'; method: 'GET' }) => Promise<Response>;

export interface HttpOptions {
  allowedHost: string;
  signal: AbortSignal;
  userAgent: string;
  fetchImpl?: FetchLike;
  maxBytes?: number;
  /** Retry once on 503 ServerOverloaded honoring Retry-After + jitter (capped at 2500ms). */
  retryOn503?: boolean;
}

const inFlight = new Map<string, Promise<unknown>>();

/** Parses Retry-After (seconds or HTTP date). Bounded to one hour. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | undefined {
  if (!value) return undefined;
  const secs = Number(value);
  const ms = Number.isFinite(secs) ? secs * 1000 : Date.parse(value) - now;
  return Number.isFinite(ms) && ms >= 0 ? Math.min(Math.round(ms), 3_600_000) : undefined;
}

async function readCapped(res: Response, maxBytes: number): Promise<string> {
  const declared = Number(res.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) throw new RemoteProviderError('error');
  if (!res.body) throw new RemoteProviderError('error');
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      throw new RemoteProviderError('error');
    }
    chunks.push(value);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(Buffer.concat(chunks));
}

async function fetchOnce(url: string, opts: HttpOptions): Promise<Response> {
  const doFetch: FetchLike = opts.fetchImpl ?? ((u, init) => fetch(u, init));
  try {
    return await doFetch(url, {
      method: 'GET',
      signal: opts.signal,
      redirect: 'error',
      credentials: 'omit',
      headers: { Accept: 'application/json', 'User-Agent': opts.userAgent },
    });
  } catch {
    throw new RemoteProviderError(opts.signal.aborted ? 'timeout' : 'unavailable');
  }
}

/** GET a JSON document. `null` means the provider answered 404 (no such entry). */
export function getJson(url: string, opts: HttpOptions): Promise<unknown | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return Promise.reject(new RemoteProviderError('error'));
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== opts.allowedHost || parsed.username || parsed.password || parsed.port) {
    return Promise.reject(new RemoteProviderError('error'));
  }
  const existing = inFlight.get(url);
  if (existing) return existing; // duplicate request while one is pending: share it
  const run = (async (): Promise<unknown | null> => {
    let res = await fetchOnce(url, opts);
    if (res.status === 503 && opts.retryOn503 !== false && !opts.signal.aborted) {
      const baseMs = parseRetryAfter(res.headers.get('retry-after')) ?? 1000;
      const jitter = Math.round(baseMs * Math.random() * 0.3);
      const waitMs = Math.min(baseMs + jitter, 2500);
      await defaultSleep(waitMs, opts.signal);
      res = await fetchOnce(url, opts);
    }
    if (res.status === 404) return null;
    if (res.status === 401 || res.status === 403) throw new RemoteProviderError('unauthorized');
    if (res.status === 429) throw new RemoteProviderError('rate-limited', parseRetryAfter(res.headers.get('retry-after')));
    if (res.status === 503) throw new RemoteProviderError('unavailable', parseRetryAfter(res.headers.get('retry-after')));
    if (res.status >= 500) throw new RemoteProviderError('unavailable');
    if (!res.ok) throw new RemoteProviderError('error');
    const text = await readCapped(res, opts.maxBytes ?? MAX_RESPONSE_BYTES);
    try {
      return JSON.parse(text) as unknown;
    } catch {
      throw new RemoteProviderError('error'); // malformed body
    }
  })();
  inFlight.set(url, run);
  const clear = (): void => {
    if (inFlight.get(url) === run) inFlight.delete(url);
  };
  run.then(clear, clear);
  return run;
}

/**
 * Minimum spacing between request starts for one provider. Waits briefly when that is cheap, otherwise fails with
 * 'rate-limited' so the service puts the provider on cool-down rather than queueing unbounded work.
 */
export class RequestGate {
  private next = 0;
  constructor(
    private readonly minIntervalMs: number,
    private readonly maxWaitMs = 2000,
    private readonly now: () => number = Date.now,
    private readonly sleep: (ms: number, signal: AbortSignal) => Promise<void> = defaultSleep,
  ) {}
  async acquire(signal: AbortSignal): Promise<void> {
    const t = this.now();
    const start = Math.max(t, this.next);
    const wait = start - t;
    if (wait > this.maxWaitMs) throw new RemoteProviderError('rate-limited', wait);
    this.next = start + this.minIntervalMs;
    if (wait > 0) await this.sleep(wait, signal);
  }
}

function defaultSleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new RemoteProviderError('error'));
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      reject(new RemoteProviderError('error'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}
