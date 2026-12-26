import type { LyricsDocument, LyricsMeta } from '../../types/lyrics';
import type { MatchScore } from '../../services/lyrics/trackMatcher';

/**
 * Provider contract for lyrics. A provider MUST be one of:
 *   - 'user-provided'  : files the user imported on this device;
 *   - 'licensed'       : a service with a licence/agreement covering this use (document it in docs/LYRICS-PROVIDERS-1.7.md);
 *   - 'authorized'     : another explicitly authorised source.
 * Providers never scrape streaming services or unauthorised sites. A public API alone is NOT a licence.
 */
export type LyricsAuthorization = 'user-provided' | 'licensed' | 'authorized';

export interface LyricsCandidate {
  id: string;
  providerId: string;
  meta: LyricsMeta;
  match: MatchScore;
  /** True when the user explicitly associated this lyric with the track. */
  pinned: boolean;
  /** True when the provider explicitly marked this track as instrumental. */
  instrumental?: boolean;
}

export type SearchOutcome =
  | { status: 'match'; candidate: LyricsCandidate }
  | { status: 'choose'; candidates: LyricsCandidate[] }
  | { status: 'none' };

/**
 * What a provider may do with the lyric text it returns (1.7).
 *  - metadataTtlMs : how long search results (titles/artists/ids, NO lyric text) may be reused. 0 = never.
 *  - textTtlMs     : how long lyric TEXT may be kept. 0 = never stored anywhere (default for every online provider).
 *  - persist       : may the text survive an app restart (only meaningful when textTtlMs > 0).
 * Defaults are the most restrictive. A provider may only loosen them if its documented terms say so.
 */
export interface CachePolicy {
  metadataTtlMs: number;
  textTtlMs: number;
  persist: boolean;
}

export const NO_TEXT_CACHE: CachePolicy = { metadataTtlMs: 10 * 60_000, textTtlMs: 0, persist: false };
export const NO_CACHE: CachePolicy = { metadataTtlMs: 0, textTtlMs: 0, persist: false };

export interface LyricsProviderInfo {
  id: string;
  authorization: LyricsAuthorization;
  /** Human-readable data disclosure; empty for fully local providers. */
  dataTransmitted: string;
  /** Lower runs first. Local (user-provided) lyrics are always 0. */
  priority?: number;
  /** True for providers that talk to the network (subject to the automatic-discovery switch, offline handling, caching rules). */
  remote?: boolean;
  displayName?: string;
  attribution?: string;
  cachePolicy?: CachePolicy;
}

/** Why a provider could not answer. Distinct from "no lyrics": the song may well have lyrics. */
export type ProviderFailureCode = 'unavailable' | 'offline' | 'timeout' | 'rate-limited' | 'unauthorized' | 'error';

export class LyricsProviderError extends Error {
  constructor(
    readonly code: ProviderFailureCode,
    message?: string,
    readonly retryAfterMs?: number,
  ) {
    super(message ?? code);
    this.name = 'LyricsProviderError';
  }
}

/** Whether a provider can be asked right now. 'not-configured' / 'disabled' are silent skips (nothing to report). */
export type ProviderAvailability = 'ready' | 'not-configured' | 'disabled' | 'offline';

export interface LyricsSourceProvider {
  readonly info: LyricsProviderInfo;
  /** Optional. Providers without it are always ready. */
  availability?(): Promise<ProviderAvailability> | ProviderAvailability;
  search(track: LyricsMeta, signal: AbortSignal): Promise<SearchOutcome>;
  load(candidate: LyricsCandidate, signal: AbortSignal): Promise<LyricsDocument | null>;
}
