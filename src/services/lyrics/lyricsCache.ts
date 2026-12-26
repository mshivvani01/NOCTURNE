import type { CachePolicy } from '../../providers/lyrics/types';
import type { LyricsCredit, LyricsKind } from '../../types/lyrics';
import { detectLyricsLanguage } from './languageDetector';
import type { LyricsLanguageClass } from './languageDetector';
import type { KeyValueStorage } from './lyricsLibrary';

/**
 * Provider-aware lyrics cache (V4.1).
 *
 * Two separate stores, because the rules differ:
 *  - metadata : search results (titles, artists, ids; NO lyric text). Short TTL, memory only.
 *  - text     : lyric text + verified attribution/language/sync metadata. Stored ONLY when the provider's
 *               CachePolicy.textTtlMs > 0; persisted to disk ONLY when CachePolicy.persist is true.
 * Expired entries are never returned (even when offline) and are pruned. `clear()` removes everything.
 */
export const LEGACY_CACHE_KEY = 'nocturne.lyricsCache.v1';
export const CACHE_KEY = 'nocturne.lyricsCache.v2';
export const MAX_CACHED_TEXTS = 100;

export type CachedSyncQuality = 'word-synchronized' | 'line-synchronized' | 'unsynchronized';

export interface CachedTextExtras {
  kind?: LyricsKind;
  credit?: LyricsCredit;
  trackKey?: string;
  languageClass?: LyricsLanguageClass;
  syncQuality?: CachedSyncQuality;
}

interface Timed<T> {
  value: T;
  expires: number;
}

interface TimedText extends Timed<string>, CachedTextExtras {}

type PersistedText = {
  providerId: string;
  id: string;
  value: string;
  expires: number;
  kind?: LyricsKind;
  credit?: LyricsCredit;
  trackKey?: string;
  languageClass?: LyricsLanguageClass;
  syncQuality?: CachedSyncQuality;
};

export class LyricsCache {
  private meta = new Map<string, Timed<unknown>>();
  private text = new Map<string, TimedText>();
  /** Persisted text is tracked per entry so that a non-persistent provider's text can never reach the disk. */
  private persistable = new Set<string>();

  constructor(
    private readonly storage: KeyValueStorage | null,
    private readonly now: () => number = () => Date.now(),
  ) {
    this.loadPersisted();
  }

  private static k(providerId: string, key: string): string {
    return `${providerId}\u0000${key}`;
  }

  getMeta<T>(providerId: string, key: string): T | undefined {
    const e = this.meta.get(LyricsCache.k(providerId, key));
    if (!e) return undefined;
    if (e.expires <= this.now()) {
      this.meta.delete(LyricsCache.k(providerId, key));
      return undefined;
    }
    return e.value as T;
  }

  /** Metadata only: callers must never pass lyric text here. */
  setMeta(providerId: string, key: string, value: unknown, policy: CachePolicy): void {
    if (policy.metadataTtlMs <= 0) return;
    this.meta.set(LyricsCache.k(providerId, key), { value, expires: this.now() + policy.metadataTtlMs });
  }

  getText(providerId: string, id: string): string | undefined {
    const e = this.text.get(LyricsCache.k(providerId, id));
    if (!e) return undefined;
    if (e.expires <= this.now()) {
      this.text.delete(LyricsCache.k(providerId, id));
      this.persistable.delete(LyricsCache.k(providerId, id));
      this.persist();
      return undefined;
    }
    return e.value;
  }

  getTextEntry(providerId: string, id: string): (TimedText & { id: string }) | undefined {
    const e = this.text.get(LyricsCache.k(providerId, id));
    if (!e) return undefined;
    if (e.expires <= this.now()) {
      this.text.delete(LyricsCache.k(providerId, id));
      this.persistable.delete(LyricsCache.k(providerId, id));
      this.persist();
      return undefined;
    }
    return { ...e, id };
  }

  findByTrackKey(providerId: string, trackKey: string): (TimedText & { id: string }) | undefined {
    const t = this.now();
    const prefix = `${providerId}\u0000`;
    for (const [k, e] of this.text) {
      if (!k.startsWith(prefix)) continue;
      if (e.expires <= t) continue;
      if (e.trackKey === trackKey) {
        return { ...e, id: k.slice(prefix.length) };
      }
    }
    return undefined;
  }

  /** Returns true when the text was stored (i.e. the provider's policy permits it). */
  setText(providerId: string, id: string, value: string, policy: CachePolicy, extras: CachedTextExtras = {}): boolean {
    if (policy.textTtlMs <= 0) return false;
    const key = LyricsCache.k(providerId, id);
    // Deduplicate: if same trackKey already exists under a different id for this provider, replace older entry
    if (extras.trackKey) {
      const prefix = `${providerId}\u0000`;
      for (const [existingKey, existing] of this.text) {
        if (existingKey !== key && existingKey.startsWith(prefix) && existing.trackKey === extras.trackKey) {
          this.text.delete(existingKey);
          this.persistable.delete(existingKey);
        }
      }
    }
    this.text.set(key, {
      value,
      expires: this.now() + policy.textTtlMs,
      ...extras,
    });
    while (this.text.size > MAX_CACHED_TEXTS) {
      const oldest = this.text.keys().next().value;
      if (oldest === undefined) break;
      this.text.delete(oldest);
      this.persistable.delete(oldest);
    }
    if (policy.persist) this.persistWith(providerId, id);
    return true;
  }

  invalidate(providerId: string, id: string): void {
    const key = LyricsCache.k(providerId, id);
    if (this.text.delete(key)) {
      this.persistable.delete(key);
      this.persist();
    }
  }

  private persistWith(providerId: string, id: string): void {
    this.persistable.add(LyricsCache.k(providerId, id));
    this.persist();
  }

  private persist(): void {
    if (!this.storage) return;
    const rows: PersistedText[] = [];
    for (const [k, e] of this.text) {
      if (!this.persistable.has(k) || e.expires <= this.now()) continue;
      const [providerId, id] = k.split('\u0000');
      rows.push({
        providerId,
        id,
        value: e.value,
        expires: e.expires,
        ...(e.kind ? { kind: e.kind } : {}),
        ...(e.credit ? { credit: e.credit } : {}),
        ...(e.trackKey ? { trackKey: e.trackKey } : {}),
        ...(e.languageClass ? { languageClass: e.languageClass } : {}),
        ...(e.syncQuality ? { syncQuality: e.syncQuality } : {}),
      });
    }
    try {
      if (rows.length === 0) this.storage.setItem(CACHE_KEY, '[]');
      else this.storage.setItem(CACHE_KEY, JSON.stringify(rows));
    } catch {
      /* storage unavailable: the in-memory copy still works */
    }
  }

  private loadPersisted(): void {
    try {
      const rawV2 = this.storage?.getItem(CACHE_KEY);
      if (rawV2) {
        const parsed: unknown = JSON.parse(rawV2);
        if (Array.isArray(parsed)) {
          const t = this.now();
          for (const r of parsed as PersistedText[]) {
            if (typeof r?.providerId !== 'string' || typeof r.id !== 'string' || typeof r.value !== 'string' || typeof r.expires !== 'number') continue;
            if (r.expires <= t) continue;
            const k = LyricsCache.k(r.providerId, r.id);
            this.text.set(k, {
              value: r.value,
              expires: r.expires,
              kind: r.kind,
              credit: r.credit,
              trackKey: r.trackKey,
              languageClass: r.languageClass,
              syncQuality: r.syncQuality,
            });
            this.persistable.add(k);
          }
        }
        return;
      }

      // Revalidate legacy v1 entries through V4.1 language detector and migrate only valid English/mixed entries.
      const rawV1 = this.storage?.getItem(LEGACY_CACHE_KEY);
      if (rawV1) {
        const parsed: unknown = JSON.parse(rawV1);
        if (Array.isArray(parsed)) {
          const t = this.now();
          for (const r of parsed as PersistedText[]) {
            if (typeof r?.providerId !== 'string' || typeof r.id !== 'string' || typeof r.value !== 'string' || typeof r.expires !== 'number') continue;
            if (r.expires <= t) continue;
            const lang = detectLyricsLanguage(r.value, 'lrc');
            if (lang.classification !== 'english' && lang.classification !== 'mixed') continue;
            const text = lang.classification === 'mixed' && lang.filteredText ? lang.filteredText : r.value;
            const k = LyricsCache.k(r.providerId, r.id);
            this.text.set(k, {
              value: text,
              expires: r.expires,
              languageClass: lang.classification,
            });
            this.persistable.add(k);
          }
          this.persist();
        }
      }
    } catch {
      /* corrupt cache: ignored, rebuilt on demand */
    }
  }

  /** Drops expired entries from both stores. */
  prune(): void {
    const t = this.now();
    for (const [k, e] of this.meta) if (e.expires <= t) this.meta.delete(k);
    for (const [k, e] of this.text) {
      if (e.expires <= t) {
        this.text.delete(k);
        this.persistable.delete(k);
      }
    }
    this.persist();
  }

  /** Removes every cached item (metadata and text, memory and disk). */
  clear(): void {
    this.meta.clear();
    this.text.clear();
    this.persistable.clear();
    try {
      this.storage?.setItem(CACHE_KEY, '[]');
      this.storage?.setItem(LEGACY_CACHE_KEY, '[]');
    } catch {
      /* ignore */
    }
  }

  stats(): { metadata: number; text: number } {
    this.prune();
    return { metadata: this.meta.size, text: this.text.size };
  }
}
