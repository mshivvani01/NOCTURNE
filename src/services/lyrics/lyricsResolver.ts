import type { LyricsDocument, LyricsMeta } from '../../types/lyrics';
import { LyricsProviderError } from '../../providers/lyrics/types';
import type { LyricsCandidate, LyricsSourceProvider, ProviderFailureCode } from '../../providers/lyrics/types';
import { enforceEnglishPolicy } from './languageDetector';

export interface LyricsFailure {
  code: ProviderFailureCode;
  retryAfterMs?: number;
}

export type ResolveResult =
  | { status: 'ready'; document: LyricsDocument; candidate: LyricsCandidate; providerLatencyMs?: number }
  | { status: 'choose'; candidates: LyricsCandidate[] }
  | { status: 'missing' }
  | { status: 'unsupported-language' }
  | { status: 'instrumental' }
  /**
   * 3.2.0: no online provider could be asked at all (none is configured/authorized, or online lookup is switched off) and
   * the local library had nothing. Distinct from 'missing' so the UI never claims a song has no lyrics when nobody looked.
   */
  | { status: 'not-configured'; reason: 'not-configured' | 'disabled' }
  /** At least one provider could not answer (and none produced lyrics). The song may still have lyrics. */
  | { status: 'unavailable'; failure: LyricsFailure }
  | { status: 'error'; message: string }
  | { status: 'stale' };

export interface ResolverOptions {
  /** Per-provider time budget for search and for load (each). */
  timeoutMs?: number;
  /** Extra switch (settings). Providers rejected here are skipped silently. */
  isEnabled?: (provider: LyricsSourceProvider) => boolean;
  /** V4.0: enforce English-only lyrics detection and mixed-language filtering. */
  englishOnly?: () => boolean;
}

export const DEFAULT_PROVIDER_TIMEOUT_MS = 8000;
const SEVERITY: Record<ProviderFailureCode, number> = { 'rate-limited': 5, unauthorized: 4, offline: 3, timeout: 2, unavailable: 1, error: 0 };

function toFailure(error: unknown): LyricsFailure {
  if (error instanceof LyricsProviderError) return { code: error.code, retryAfterMs: error.retryAfterMs };
  return { code: 'error' };
}

/** Rejects with a 'timeout' failure when the provider neither answers nor honours the abort signal. */
async function bounded<T>(run: (signal: AbortSignal) => Promise<T>, parent: AbortSignal, ms: number): Promise<T> {
  const child = new AbortController();
  const onAbort = (): void => child.abort();
  parent.addEventListener('abort', onAbort, { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      run(child.signal),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new RemoteTimeoutError()); // settle first: a provider that rejects on abort must not mask the timeout
          child.abort();
        }, ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
    parent.removeEventListener('abort', onAbort);
  }
}

class RemoteTimeoutError extends LyricsProviderError {
  constructor() {
    super('timeout');
  }
}

/**
 * Queries providers in priority order. Every call gets a token; if a newer resolve() starts (track changed) the older one
 * is aborted and its result is reported as 'stale' so it can never be applied to the wrong song.
 * A non-pinned match is only accepted automatically when its confidence is high; anything weaker goes to the user.
 */
export class LyricsResolver {
  private token = 0;
  private controller: AbortController | null = null;
  private readonly timeoutMs: number;

  constructor(
    private readonly providers: readonly LyricsSourceProvider[],
    private readonly options: ResolverOptions = {},
  ) {
    this.timeoutMs = options.timeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;
  }

  /** Providers in the order they are asked (stable sort by priority, then registration order). */
  ordered(): LyricsSourceProvider[] {
    return this.providers.map((p, i) => ({ p, i })).sort((a, b) => (a.p.info.priority ?? 100) - (b.p.info.priority ?? 100) || a.i - b.i).map((x) => x.p);
  }

  cancel(): void {
    this.token++;
    this.controller?.abort();
    this.controller = null;
  }

  private applyLanguagePolicy(doc: LyricsDocument, candidate: LyricsCandidate): ResolveResult {
    if (candidate.instrumental) return { status: 'instrumental' };
    const policy = enforceEnglishPolicy(doc.text, doc.kind, {
      englishOnly: Boolean(this.options.englishOnly?.()),
      instrumental: candidate.instrumental,
    });
    switch (policy.status) {
      case 'ready':
        return { status: 'ready', document: policy.text === doc.text ? doc : { ...doc, text: policy.text }, candidate };
      case 'unsupported-language':
        return { status: 'unsupported-language' };
      case 'instrumental':
        return { status: 'instrumental' };
      case 'ambiguous':
        // Uncertain language must never be displayed automatically.
        return { status: 'missing' };
    }
  }

  async resolve(track: LyricsMeta): Promise<ResolveResult> {
    this.cancel();
    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const mine = this.token;
    const controller = new AbortController();
    this.controller = controller;
    const stale = (): boolean => mine !== this.token || controller.signal.aborted;
    const choices: LyricsCandidate[] = [];
    const worst: { failure: LyricsFailure | null } = { failure: null };
    let skipped: 'not-configured' | 'disabled' | null = null;
    let sawUnsupportedLanguage = false;
    let sawInstrumental = false;
    const noteSkip = (reason: 'not-configured' | 'disabled'): void => {
      if (skipped !== 'disabled') skipped = reason;
    };
    const note = (f: LyricsFailure): void => {
      if (!worst.failure || SEVERITY[f.code] > SEVERITY[worst.failure.code]) worst.failure = f;
    };

    for (const provider of this.ordered()) {
      if (this.options.isEnabled && !this.options.isEnabled(provider)) {
        if (provider.info.remote) noteSkip('disabled');
        continue;
      }
      try {
        if (provider.availability) {
          const a = await provider.availability();
          if (stale()) return { status: 'stale' };
          if (a === 'not-configured' || a === 'disabled') {
            if (provider.info.remote) noteSkip(a);
            continue;
          }
          if (a === 'offline') {
            note({ code: 'offline' });
            continue;
          }
        }
        const out = await bounded((s) => provider.search(track, s), controller.signal, this.timeoutMs);
        if (stale()) return { status: 'stale' };
        if (out.status === 'match') {
          if (!out.candidate.pinned && !out.candidate.match.strong) {
            choices.push(out.candidate); // low/medium confidence is never applied silently
            continue;
          }
          if (out.candidate.instrumental) {
            sawInstrumental = true;
            continue;
          }
          const doc = await bounded((s) => provider.load(out.candidate, s), controller.signal, this.timeoutMs);
          if (stale()) return { status: 'stale' };
          if (doc) {
            const checked = this.applyLanguagePolicy(doc, out.candidate);
            if (checked.status === 'ready') {
              const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt);
              return { ...checked, providerLatencyMs: elapsed };
            }
            if (checked.status === 'unsupported-language') sawUnsupportedLanguage = true;
            if (checked.status === 'instrumental') sawInstrumental = true;
          }
        } else if (out.status === 'choose') {
          choices.push(...out.candidates);
        }
      } catch (error) {
        if (stale()) return { status: 'stale' };
        const f = toFailure(error);
        note(f);
        console.warn(`[NOCTURNE] lyrics provider ${provider.info.id} failed: ${f.code}`);
      }
    }
    if (sawInstrumental && choices.length === 0) return { status: 'instrumental' };
    if (sawUnsupportedLanguage && choices.length === 0) return { status: 'unsupported-language' };
    if (choices.length > 0) return { status: 'choose', candidates: choices.sort((a, b) => b.match.score - a.match.score).slice(0, 6) };
    const failure = worst.failure;
    if (failure) return failure.code === 'error' ? { status: 'error', message: 'Lyrics are temporarily unavailable.' } : { status: 'unavailable', failure };
    if (skipped) return { status: 'not-configured', reason: skipped };
    return { status: 'missing' };
  }

  /** Loads one specific candidate (user picked it from the list). */
  async loadCandidate(candidate: LyricsCandidate): Promise<ResolveResult> {
    this.cancel();
    const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const mine = this.token;
    const controller = new AbortController();
    this.controller = controller;
    if (candidate.instrumental) return { status: 'instrumental' };
    const provider = this.providers.find((p) => p.info.id === candidate.providerId);
    if (!provider) return { status: 'missing' };
    try {
      const doc = await bounded((s) => provider.load(candidate, s), controller.signal, this.timeoutMs);
      if (mine !== this.token || controller.signal.aborted) return { status: 'stale' };
      if (!doc) return { status: 'missing' };
      const checked = this.applyLanguagePolicy(doc, candidate);
      if (checked.status === 'ready') {
        const elapsed = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt);
        return { ...checked, providerLatencyMs: elapsed };
      }
      return checked;
    } catch (error) {
      if (mine !== this.token) return { status: 'stale' };
      const f = toFailure(error);
      return f.code === 'error' ? { status: 'error', message: 'Lyrics could not be loaded.' } : { status: 'unavailable', failure: f };
    }
  }
}
