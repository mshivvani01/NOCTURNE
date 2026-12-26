import type { MediaEvent, MediaInfo, MediaSnapshot, MediaWireState, PlaybackStatus } from '../../types/media';
import { trackKeyOf } from '../lyrics/trackMatcher';

export const EMPTY_SNAPSHOT: MediaSnapshot = {
  presence: 'none',
  info: null,
  status: 'stopped',
  positionMs: null,
  receivedAt: 0,
  trackKey: null,
};

function mapStatus(s: MediaWireState['status']): PlaybackStatus {
  if (s === 'playing') return 'playing';
  if (s === 'paused') return 'paused';
  if (s === 'stopped' || s === 'closed') return 'stopped';
  // 'changing' is a transient SMTC state; treat it as "unknown" so it never flips lyrics on and off.
  return 'unknown';
}

/** Converts a sanitised wire state into a snapshot. Pure. */
export function toSnapshot(wire: MediaWireState, now: number): MediaSnapshot {
  if (wire.provider === 'unavailable') {
    return { presence: 'unavailable', reason: wire.reason, info: null, status: 'unknown', positionMs: null, receivedAt: now, trackKey: null };
  }
  if (!wire.session) return { ...EMPTY_SNAPSHOT, receivedAt: now };
  const info: MediaInfo = {};
  if (wire.title) info.title = wire.title;
  if (wire.artist) info.artist = wire.artist;
  if (wire.album) info.album = wire.album;
  if (wire.app) info.app = wire.app;
  if (wire.durationMs) info.durationMs = wire.durationMs;
  const trackKey = trackKeyOf(info);
  return {
    presence: trackKey ? 'active' : 'no-metadata',
    info: trackKey || info.app ? info : null,
    status: mapStatus(wire.status),
    positionMs: wire.positionMs ?? null,
    receivedAt: now,
    trackKey,
  };
}

/** Best estimate of the current position at time `now`, extrapolating while playing. */
export function estimatePosition(snapshot: MediaSnapshot, now: number): number | null {
  if (snapshot.positionMs === null) return null;
  let p = snapshot.positionMs;
  if (snapshot.status === 'playing') p += Math.max(0, now - snapshot.receivedAt);
  const d = snapshot.info?.durationMs;
  return d ? Math.min(p, d) : p;
}

/**
 * Turns a stream of media states into de-duplicated events:
 *  - exactly one `track-change` per new track (identical consecutive states emit nothing);
 *  - `status-change` for pause/resume/stop;
 *  - `session-lost` when the session disappears (the last known snapshot is still available);
 *  - rapid track changes simply yield one event per distinct track, in order.
 */
export class MediaTracker {
  private current: MediaSnapshot = EMPTY_SNAPSHOT;
  private lastTrackKey: string | null = null;

  constructor(private readonly onEvent: (event: MediaEvent) => void) {}

  get snapshot(): MediaSnapshot {
    return this.current;
  }

  push(wire: MediaWireState, now: number): void {
    const next = toSnapshot(wire, now);
    const prev = this.current;
    this.current = next;

    if (next.presence !== prev.presence) {
      if (prev.presence === 'active' && next.presence !== 'active') {
        // A session that still exists but exposes no title (e.g. the player is between songs) is no longer "the same
        // track": forget it, so whatever comes next (even the same song) is a new track-change and reloads lyrics.
        if (next.presence === 'no-metadata') this.lastTrackKey = null;
        this.onEvent({ type: 'session-lost', snapshot: next, lastKey: prev.trackKey });
      } else {
        this.onEvent({ type: 'presence-change', snapshot: next });
      }
    }

    if (next.trackKey !== null && next.trackKey !== this.lastTrackKey) {
      const previousKey = this.lastTrackKey;
      this.lastTrackKey = next.trackKey;
      this.onEvent({ type: 'track-change', snapshot: next, previousKey });
      return;
    }

    if (next.trackKey !== null && next.trackKey === prev.trackKey) {
      if (next.status !== prev.status) {
        this.onEvent({ type: 'status-change', snapshot: next, previous: prev.status });
      }
      // Seeking back to the start of the same track emits 'position' so PlaybackClock seeks immediately without re-fetching lyrics.
      this.onEvent({ type: 'position', snapshot: next });
    } else if (next.trackKey !== null && next.trackKey === this.lastTrackKey && prev.trackKey === null) {
      // The same track reappeared after the session vanished: resume, do not reset.
      this.onEvent({ type: 'position', snapshot: next });
    }
  }
}
