import type { LyricsCredit, LyricsDocument, LyricsMeta } from '../../types/lyrics';
import { detectLyricsLanguage } from '../../services/lyrics/languageDetector';
import type { CachedSyncQuality, LyricsCache } from '../../services/lyrics/lyricsCache';
import { trackKeyOf } from '../../services/lyrics/trackMatcher';
import { LyricsProviderError, NO_TEXT_CACHE } from './types';
import type { LyricsCandidate, LyricsSourceProvider, ProviderAvailability, SearchOutcome } from './types';

function inferSyncQuality(doc: LyricsDocument): CachedSyncQuality {
  if (doc.kind === 'txt') return 'unsynchronized';
  if (/<\d{1,3}:\d{1,2}(?:\.\d{1,3})?>/.test(doc.text)) return 'word-synchronized';
  return 'line-synchronized';
}

/**
 * Wraps a (remote) provider with the cache, applying THAT provider's CachePolicy. Valid cache entries are served even
 * offline (including across app restarts when persisted); expired entries are never served.
 */
export class CachedProvider implements LyricsSourceProvider {
  constructor(
    private readonly inner: LyricsSourceProvider,
    private readonly cache: LyricsCache,
    private readonly isOnline: () => boolean = () => (typeof navigator === 'undefined' ? true : navigator.onLine),
  ) {}

  /** Always the wrapped provider's current info (its cache policy may change once its provider list is known). */
  get info(): LyricsSourceProvider['info'] {
    return this.inner.info;
  }

  private get policy() {
    return this.inner.info.cachePolicy ?? NO_TEXT_CACHE;
  }

  availability(): Promise<ProviderAvailability> | ProviderAvailability {
    return this.inner.availability ? this.inner.availability() : 'ready';
  }

  async search(track: LyricsMeta, signal: AbortSignal): Promise<SearchOutcome> {
    const key = trackKeyOf(track);
    const id = this.info.id;
    if (key) {
      const hit = this.cache.getMeta<SearchOutcome>(id, `s:${key}:${Math.round((track.durationMs ?? 0) / 1000)}`);
      if (hit) return hit;
      // Offline recovery across restarts: check persisted text cache by verified trackKey
      if (!this.isOnline()) {
        const persisted = this.cache.findByTrackKey(id, key);
        if (persisted) {
          return {
            status: 'match',
            candidate: {
              id: persisted.id,
              providerId: id,
              meta: track,
              pinned: false,
              match: { score: 1, strong: true, reasons: ['exact'] },
            },
          };
        }
      }
    }
    if (!this.isOnline()) throw new LyricsProviderError('offline');
    const out = await this.inner.search(track, signal);
    if (key && out.status !== 'none') {
      this.cache.setMeta(id, `s:${key}:${Math.round((track.durationMs ?? 0) / 1000)}`, out, this.policy);
    }
    return out;
  }

  async load(candidate: LyricsCandidate, signal: AbortSignal): Promise<LyricsDocument | null> {
    const id = this.info.id;
    const entry = this.cache.getTextEntry(id, candidate.id);
    if (entry !== undefined) {
      const meta = this.cache.getMeta<{ kind: LyricsDocument['kind']; credit?: LyricsCredit }>(id, `d:${candidate.id}`);
      const kind = meta?.kind ?? entry.kind;
      const credit = meta?.credit ?? entry.credit;
      if (kind) {
        return {
          id: candidate.id,
          providerId: id,
          kind,
          text: entry.value,
          meta: candidate.meta,
          ...(credit ? { credit } : {}),
        };
      }
    }
    if (!this.isOnline()) throw new LyricsProviderError('offline');
    const doc = await this.inner.load(candidate, signal);
    if (doc) {
      const lang = detectLyricsLanguage(doc.text, doc.kind, { instrumental: candidate.instrumental });
      const trackKey = trackKeyOf(candidate.meta) ?? undefined;
      const stored = this.cache.setText(id, candidate.id, doc.text, this.policy, {
        kind: doc.kind,
        credit: doc.credit,
        trackKey,
        languageClass: lang.classification,
        syncQuality: inferSyncQuality(doc),
      });
      if (stored) {
        this.cache.setMeta(
          id,
          `d:${candidate.id}`,
          { kind: doc.kind, ...(doc.credit ? { credit: doc.credit } : {}) },
          { ...this.policy, metadataTtlMs: this.policy.textTtlMs },
        );
      }
    }
    return doc;
  }
}
