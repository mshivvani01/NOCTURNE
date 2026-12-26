import type { MediaWireState, PlaybackStatusWire, UnavailableReason } from '../../electron/media/mediaProtocol';

export type { MediaWireState, PlaybackStatusWire, UnavailableReason };

/** Normalised view of the current media session. Never fabricated: fields are undefined when not exposed. */
export interface MediaInfo {
  title?: string;
  artist?: string;
  album?: string;
  app?: string;
  durationMs?: number;
}

export type PlaybackStatus = 'playing' | 'paused' | 'stopped' | 'unknown';

/** What the app knows about media right now. */
export type MediaPresence =
  /** The provider cannot run (unsupported OS or helper failure). */
  | 'unavailable'
  /** Provider works; no media session exists. */
  | 'none'
  /** A session exists but exposes no usable title. */
  | 'no-metadata'
  | 'active';

export interface MediaSnapshot {
  presence: MediaPresence;
  reason?: UnavailableReason;
  info: MediaInfo | null;
  status: PlaybackStatus;
  /** Position reported at `receivedAt` (ms, performance-clock of the renderer). */
  positionMs: number | null;
  receivedAt: number;
  /** Stable identity of the current track, or null when there is none. */
  trackKey: string | null;
}

export type MediaEvent =
  | { type: 'track-change'; snapshot: MediaSnapshot; previousKey: string | null }
  | { type: 'status-change'; snapshot: MediaSnapshot; previous: PlaybackStatus }
  | { type: 'position'; snapshot: MediaSnapshot }
  | { type: 'session-lost'; snapshot: MediaSnapshot; lastKey: string | null }
  | { type: 'presence-change'; snapshot: MediaSnapshot };

/** Read-only source of media metadata. Implementations must never control or capture audio. */
export interface MediaMetadataProvider {
  readonly id: string;
  /** Subscribes to sanitised states; returns unsubscribe. Replays the latest state asynchronously if known. */
  subscribe(listener: (state: MediaWireState) => void): () => void;
}
