import type { LyricsCredit, LyricsDocument, LyricsMeta } from '../../types/lyrics';
import { sanitizeLoadResponse, sanitizeProviders, sanitizeSearchResponse } from '../../../electron/lyrics/lyricsProtocol';
import type { RemoteProviderStatus } from '../../../electron/lyrics/lyricsProtocol';
import { matchTrack } from '../../services/lyrics/trackMatcher';
import type { MatchOptions } from '../../services/lyrics/trackMatcher';
import { LyricsProviderError, NO_TEXT_CACHE } from './types';
import type { CachePolicy, LyricsCandidate, LyricsProviderInfo, LyricsSourceProvider, ProviderAvailability, SearchOutcome } from './types';

export const REMOTE_PROVIDER_ID = 'online';

type Api = NonNullable<Window['nocturne']>;

let counter = 0;
function newRequestId(): string {
  counter = (counter + 1) % 1_000_000;
  return `r${Date.now().toString(36)}${counter.toString(36)}`;
}

/**
 * Renderer-side adapter for the main-process lyrics service. It holds no credentials and opens no connection:
 * everything goes through the preload's validated IPC. With no provider compiled in (1.7.0) it reports
 * 'not-configured' and is skipped silently, so a missing provider is never shown as "no lyrics".
 */
export class IpcRemoteProvider implements LyricsSourceProvider {
  private providers: RemoteProviderStatus[] | null = null;

  constructor(
    private readonly api: Api | undefined = typeof window === 'undefined' ? undefined : window.nocturne,
    private readonly disabledIds: () => string[] = () => [],
    private readonly matchOptions: () => MatchOptions = () => ({}),
  ) {}

  get info(): LyricsProviderInfo {
    const list = (this.providers ?? []).filter((p) => p.configured);
    const policy: CachePolicy = list.length
      ? {
          metadataTtlMs: Math.min(...list.map((p) => p.cachePolicy.metadataTtlMs)),
          textTtlMs: Math.min(...list.map((p) => p.cachePolicy.textTtlMs)), // the most restrictive provider wins
          persist: list.every((p) => p.cachePolicy.persist),
        }
      : NO_TEXT_CACHE;
    return {
      id: REMOTE_PROVIDER_ID,
      authorization: 'licensed',
      remote: true,
      priority: 50,
      displayName: 'Online lyrics',
      dataTransmitted: list.length ? list.map((p) => `${p.displayName}: ${p.dataTransmitted}`).join(' ') : 'Nothing: no online provider is configured.',
      attribution: list.map((p) => p.attribution).filter(Boolean).join(' · ') || undefined,
      cachePolicy: policy,
    };
  }

  async refreshProviders(): Promise<RemoteProviderStatus[]> {
    try {
      this.providers = this.api?.getLyricsProviders ? sanitizeProviders(await this.api.getLyricsProviders()) : [];
    } catch {
      this.providers = [];
    }
    return this.providers;
  }

  async availability(): Promise<ProviderAvailability> {
    const list = this.providers ?? (await this.refreshProviders());
    if (!list.some((p) => p.configured)) return 'not-configured';
    if (list.every((p) => this.disabledIds().includes(p.id) || !p.configured)) return 'disabled';
    return typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'ready';
  }

  async search(track: LyricsMeta, signal: AbortSignal): Promise<SearchOutcome> {
    const api = this.api;
    if (!api || !track.title) return { status: 'none' };
    const requestId = newRequestId();
    const onAbort = (): void => api.cancelLyrics(requestId);
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      const disabled = this.disabledIds();
      const raw = await api.searchLyrics({ requestId, title: track.title, artist: track.artist, album: track.album, durationMs: track.durationMs, ...(disabled.length ? { disabled } : {}) });
      if (signal.aborted) return { status: 'none' };
      const res = sanitizeSearchResponse(raw);
      switch (res.status) {
        case 'none':
        case 'no-provider':
          return { status: 'none' };
        case 'results': {
          const items = res.candidates.map((c) => ({
            id: `${c.providerId}:${c.id}`,
            meta: { title: c.title, artist: c.artist, album: c.album, durationMs: c.durationMs } as LyricsMeta,
            synced: c.synced,
            instrumental: c.instrumental,
          }));
          const out = matchTrack(track, items, this.matchOptions());
          const toCandidate = (item: (typeof items)[number], match: LyricsCandidate['match']): LyricsCandidate => ({
            id: item.id,
            providerId: REMOTE_PROVIDER_ID,
            meta: item.meta,
            match,
            pinned: false,
            ...(item.instrumental ? { instrumental: true } : {}),
          });
          if (out.status === 'match') return { status: 'match', candidate: toCandidate(out.best.item, out.best.match) };
          if (out.status === 'choose') return { status: 'choose', candidates: out.candidates.map((c) => toCandidate(c.item, c.match)) };
          return { status: 'none' };
        }
        default:
          throw new LyricsProviderError(res.status === 'error' ? 'unavailable' : res.status, undefined, 'retryAfterMs' in res ? res.retryAfterMs : undefined);
      }
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  }

  async load(candidate: LyricsCandidate, signal: AbortSignal): Promise<LyricsDocument | null> {
    const api = this.api;
    const sep = candidate.id.indexOf(':');
    if (!api || sep < 1) return null;
    const requestId = newRequestId();
    const onAbort = (): void => api.cancelLyrics(requestId);
    signal.addEventListener('abort', onAbort, { once: true });
    try {
      const res = sanitizeLoadResponse(await api.loadLyrics({ requestId, providerId: candidate.id.slice(0, sep), id: candidate.id.slice(sep + 1) }));
      if (signal.aborted) return null;
      if (res.status === 'lyrics') {
        const credit: LyricsCredit = {};
        if (res.attribution) credit.attribution = res.attribution; // 3.2.0 dropped these: retrieved lyrics were shown with no source credit
        if (res.copyright) credit.copyright = res.copyright;
        if (res.backlinkUrl) credit.backlinkUrl = res.backlinkUrl;
        return { id: candidate.id, providerId: REMOTE_PROVIDER_ID, kind: res.kind, text: res.text, meta: candidate.meta, ...(Object.keys(credit).length ? { credit } : {}) };
      }
      if (res.status === 'none') return null;
      throw new LyricsProviderError(res.status === 'error' ? 'unavailable' : res.status, undefined, 'retryAfterMs' in res ? res.retryAfterMs : undefined);
    } finally {
      signal.removeEventListener('abort', onAbort);
    }
  }
}
