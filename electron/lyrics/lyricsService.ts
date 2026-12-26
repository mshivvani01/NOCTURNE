import { cleanBacklink, cleanText, IDLE_HEALTH, MAX_CANDIDATES, MAX_LYRICS_TEXT } from './lyricsProtocol';
import type { LyricsLoadRequest, LyricsLoadResponse, LyricsSearchRequest, LyricsSearchResponse, ProviderHealth, RemoteCandidate, RemoteProviderStatus, LyricsFailureCode } from './lyricsProtocol';
import { RemoteProviderError } from './remoteProvider';
import type { RemoteLyricsProvider } from './remoteProvider';

export interface LyricsServiceOptions {
  /** Per-provider budget for one search or load. */
  timeoutMs?: number;
  /** Global cap on outgoing provider calls per window (protects providers and the user from runaway loops). */
  maxCallsPerWindow?: number;
  windowMs?: number;
  /** Most requests that may be in flight at once. */
  maxInFlight?: number;
  now?: () => number;
}

const DEFAULT_COOLDOWN_MS = 30_000;

/**
 * Main-process service layer. The renderer never talks to a provider: it sends a validated request over IPC and this
 * class decides which providers to ask, enforces time limits, abort, rate limits and cool-downs, and turns every outcome
 * into one of the protocol's explicit states. It never invents a result: no provider => 'no-provider'.
 */
export class LyricsService {
  private readonly active = new Map<string, AbortController>();
  private readonly cooldown = new Map<string, number>();
  private readonly health = new Map<string, { lastOkAt?: number; lastFailureAt?: number; lastFailureCode?: LyricsFailureCode; consecutiveFailures: number }>();
  private calls: number[] = [];
  private readonly timeoutMs: number;
  private readonly maxCalls: number;
  private readonly windowMs: number;
  private readonly maxInFlight: number;
  private readonly now: () => number;

  constructor(
    private readonly providers: readonly RemoteLyricsProvider[],
    options: LyricsServiceOptions = {},
  ) {
    this.timeoutMs = options.timeoutMs ?? 8000;
    this.maxCalls = options.maxCallsPerWindow ?? 20;
    this.windowMs = options.windowMs ?? 10_000;
    this.maxInFlight = options.maxInFlight ?? 4;
    this.now = options.now ?? Date.now;
  }

  /** Health since start (3.3.0). A request aborted because the track changed is NOT a provider failure and is never recorded. */
  private healthOf(p: RemoteLyricsProvider): ProviderHealth {
    const h = this.health.get(p.id);
    if (!h) return { ...IDLE_HEALTH };
    const until = this.coolingUntil(p);
    const status: ProviderHealth['status'] = until ? 'cooling-down' : h.consecutiveFailures > 0 ? 'degraded' : h.lastOkAt ? 'healthy' : 'idle';
    const out: ProviderHealth = { status, consecutiveFailures: h.consecutiveFailures };
    if (h.lastOkAt) out.lastOkAt = h.lastOkAt;
    if (h.lastFailureAt) out.lastFailureAt = h.lastFailureAt;
    if (h.lastFailureCode) out.lastFailureCode = h.lastFailureCode;
    if (until) out.cooldownUntil = until;
    return out;
  }

  private recordOk(p: RemoteLyricsProvider): void {
    const h = this.health.get(p.id) ?? { consecutiveFailures: 0 };
    this.health.set(p.id, { ...h, lastOkAt: this.now(), consecutiveFailures: 0 });
  }

  private recordFailure(p: RemoteLyricsProvider, code: LyricsFailureCode): void {
    const h = this.health.get(p.id) ?? { consecutiveFailures: 0 };
    this.health.set(p.id, { ...h, lastFailureAt: this.now(), lastFailureCode: code, consecutiveFailures: h.consecutiveFailures + 1 });
  }

  listProviders(): RemoteProviderStatus[] {
    return [...this.providers]
      .sort((a, b) => a.priority - b.priority)
      .map((p) => ({
        id: p.id,
        displayName: p.displayName,
        authorization: p.authorization,
        configured: p.isConfigured(),
        state: p.isConfigured() ? 'ready' : (p.dormantReason?.() ?? 'not-configured'),
        dataTransmitted: p.dataTransmitted,
        attribution: p.attribution,
        synced: p.synced,
        wordTimestamps: p.wordTimestamps,
        priority: p.priority,
        cachePolicy: p.cachePolicy ?? { metadataTtlMs: 10 * 60_000, textTtlMs: 0, persist: false },
        health: this.healthOf(p),
        obligationsPending: [...(p.obligationsPending?.() ?? [])],
      }));
  }

  private configured(disabled: readonly string[] = []): RemoteLyricsProvider[] {
    return this.providers.filter((p) => p.isConfigured() && !disabled.includes(p.id)).sort((a, b) => a.priority - b.priority);
  }

  cancel(requestId: string): void {
    this.active.get(requestId)?.abort();
    this.active.delete(requestId);
  }

  private begin(requestId: string): AbortController | null {
    this.cancel(requestId); // a repeated id supersedes the older request
    if (this.active.size >= this.maxInFlight) return null;
    const c = new AbortController();
    this.active.set(requestId, c);
    return c;
  }

  private end(requestId: string, c: AbortController): void {
    if (this.active.get(requestId) === c) this.active.delete(requestId);
  }

  private budget(): boolean {
    const t = this.now();
    this.calls = this.calls.filter((x) => t - x < this.windowMs);
    if (this.calls.length >= this.maxCalls) return false;
    this.calls.push(t);
    return true;
  }

  private async guarded<T>(provider: RemoteLyricsProvider, parent: AbortSignal, run: (s: AbortSignal) => Promise<T>): Promise<T> {
    const child = new AbortController();
    const onAbort = (): void => child.abort();
    parent.addEventListener('abort', onAbort, { once: true });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const value = await Promise.race([
        run(child.signal),
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => {
            reject(new RemoteProviderError('timeout')); // settle first: a provider that rejects on abort must not mask the timeout
            child.abort();
          }, this.timeoutMs);
        }),
      ]);
      this.recordOk(provider);
      return value;
    } catch (error) {
      if (error instanceof RemoteProviderError && error.code === 'rate-limited') this.cooldown.set(provider.id, this.now() + (error.retryAfterMs ?? DEFAULT_COOLDOWN_MS));
      if (!parent.aborted) this.recordFailure(provider, LyricsService.failure(error).code); // cancellation by a track change is not the provider's fault
      throw error;
    } finally {
      if (timer) clearTimeout(timer);
      parent.removeEventListener('abort', onAbort);
    }
  }

  private coolingUntil(p: RemoteLyricsProvider): number {
    const until = this.cooldown.get(p.id) ?? 0;
    return until > this.now() ? until : 0;
  }

  private static failure(error: unknown): { code: LyricsFailureCode; retryAfterMs?: number } {
    if (error instanceof RemoteProviderError) return { code: error.code, retryAfterMs: error.retryAfterMs };
    return { code: 'error' };
  }

  async search(req: LyricsSearchRequest): Promise<LyricsSearchResponse> {
    const providers = this.configured(req.disabled);
    if (providers.length === 0) return { status: 'no-provider' };
    const ctl = this.begin(req.requestId);
    if (!ctl) return { status: 'rate-limited', retryAfterMs: 2000 };
    const query = { title: req.title, artist: req.artist, album: req.album, durationMs: req.durationMs }; // data minimisation: nothing else leaves
    const found: RemoteCandidate[] = [];
    let worst: { code: LyricsFailureCode; retryAfterMs?: number } | null = null;
    try {
      for (const p of providers) {
        if (ctl.signal.aborted) return { status: 'error' };
        const cool = this.coolingUntil(p);
        if (cool) {
          worst = { code: 'rate-limited', retryAfterMs: cool - this.now() };
          continue;
        }
        if (!this.budget()) {
          worst = { code: 'rate-limited', retryAfterMs: this.windowMs };
          break;
        }
        try {
          const list = await this.guarded(p, ctl.signal, (s) => p.search(query, s));
          for (const c of list.slice(0, MAX_CANDIDATES)) found.push({ ...c, providerId: p.id }); // providerId is stamped here, not trusted from the provider
        } catch (error) {
          if (ctl.signal.aborted) return { status: 'error' };
          worst = LyricsService.failure(error);
        }
      }
      if (found.length > 0) return { status: 'results', candidates: found.slice(0, MAX_CANDIDATES) };
      if (worst) return { status: worst.code, retryAfterMs: worst.retryAfterMs };
      return { status: 'none' };
    } finally {
      this.end(req.requestId, ctl);
    }
  }

  async load(req: LyricsLoadRequest): Promise<LyricsLoadResponse> {
    const p = this.configured().find((x) => x.id === req.providerId);
    if (!p) return { status: 'none' };
    const cool = this.coolingUntil(p);
    if (cool) return { status: 'rate-limited', retryAfterMs: cool - this.now() };
    const ctl = this.begin(req.requestId);
    if (!ctl) return { status: 'rate-limited', retryAfterMs: 2000 };
    try {
      if (!this.budget()) return { status: 'rate-limited', retryAfterMs: this.windowMs };
      const res = await this.guarded(p, ctl.signal, (s) => p.load(req.id, s));
      if (ctl.signal.aborted) return { status: 'error' };
      if (!res || !res.text || res.text.length > MAX_LYRICS_TEXT) return { status: 'none' };
      const out: LyricsLoadResponse = { status: 'lyrics', providerId: p.id, id: req.id, kind: res.kind, text: res.text, attribution: res.attribution ?? p.attribution };
      const copyright = cleanText(res.copyright, 300);
      const backlinkUrl = cleanBacklink(res.backlinkUrl);
      if (copyright) out.copyright = copyright;
      if (backlinkUrl) out.backlinkUrl = backlinkUrl;
      return out;
    } catch (error) {
      const f = LyricsService.failure(error);
      return { status: f.code, retryAfterMs: f.retryAfterMs };
    } finally {
      this.end(req.requestId, ctl);
    }
  }
}
