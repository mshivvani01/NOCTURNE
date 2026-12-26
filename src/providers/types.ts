/**
 * Music-integration seams (PREPARATION ONLY — nothing in Phase 1.5 talks to a music service).
 *
 *   MediaSessionProvider  (future) what is playing + where it is   ─┐
 *   LyricsProvider        (future) timed words for that track       ├─> LyricSequence ─> LyricsTimelineEngine ─> ConstellationEngine
 *   DemoPlayback          (today)  built-in demo                    ─┘
 *
 * Rules for any future implementation:
 *  - no Spotify OAuth in this codebase yet; no audio capture/recording/analysis;
 *  - no scraping of lyrics from any streaming service;
 *  - lyrics + timestamps must be licensed, user-provided or otherwise authorised (see LyricsLicense).
 * The constellation renderer depends only on a LyricSequence, never on a provider.
 */
import type { LyricSequence } from '../types/lyrics';

export interface TrackRef {
  /** Provider-specific opaque id, if any. */
  id?: string;
  title: string;
  artist?: string;
  durationMs?: number;
}

export interface MediaSessionState {
  track: TrackRef | null;
  isPlaying: boolean;
  positionMs: number;
}

/** Future: read-only "what is playing" metadata. Must never control or capture audio. */
export interface MediaSessionProvider {
  readonly id: string;
  readonly kind: 'none' | 'external';
  getState(): Promise<MediaSessionState | null>;
  subscribe(listener: (state: MediaSessionState | null) => void): () => void;
}

export type LyricsLicense = 'builtin-original' | 'user-provided' | 'licensed';

/** Future: supplies authorised timed lyrics for a track. Returns null when none are available. */
export interface LyricsProvider {
  readonly id: string;
  readonly license: LyricsLicense;
  getSequence(track: TrackRef): Promise<LyricSequence | null>;
}

/** Where the words on screen come from. The UI labels this clearly so demo is never mistaken for real playback. */
export type PlaybackSourceKind = 'demo';
