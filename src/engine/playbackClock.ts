/**
 * Playback position engine (1.9). Pure and deterministic: time is always passed in, nothing here owns a timer.
 *
 * SMTC reports a position roughly once a second (and the 1.6+ SMTC script already extrapolates from the platform's
 * LastUpdatedTime). Between reports this clock free-runs at 1x while playing and holds while paused. Each new report
 * is compared with the clock's own prediction ("drift") and handled by the DRIFT STRATEGY below.
 *
 * DRIFT STRATEGY (all thresholds exported and tested)
 *   |drift| <= DEADBAND_MS          : ignore. The clock is already right; reacting to 1 s report jitter would make
 *                                      word highlights stutter.
 *   DEADBAND < |drift| <= SEEK_MS   : SLEW. The visible position is blended toward the report over SLEW_MS. A backward
 *                                      correction is stretched so the clock never runs below half speed or in reverse.
 *   |drift| > SEEK_MS               : treat as a user seek / restart: jump (reported as `seek`) so words re-align at once.
 *   paused                          : hold at the reported position (snap if it differs by more than PAUSE_SNAP_MS).
 *   track change                    : reset(); the previous track's position is never reused.
 *   report missing/invalid          : rejected; the clock keeps estimating, quality degrades to stale, then unavailable.
 *
 * Accuracy honesty: this makes the CLOCK steady (typically within ~0.1-0.3 s of the player, unverified on Windows).
 * It says nothing about lyric timing: line-timed LRC stays "estimated", only enhanced LRC carries exact word times.
 */
export const DEADBAND_MS = 120;
export const SEEK_MS = 2000;
export const SLEW_MS = 500;
export const PAUSE_SNAP_MS = 60;
/** No accepted report for this long while playing => quality 'stale' (still extrapolating). */
export const STALE_MS = 5000;
/** ...and for this long => the clock stops claiming a position at all ('unavailable'). */
export const LOST_MS = 20_000;
/** A report may exceed the known duration by this much before it is treated as invalid. */
export const DURATION_SLACK_MS = 2000;

export type ClockQuality = 'tracking' | 'stale' | 'unavailable';

export interface ClockSample {
  /** Reported position, or null/undefined when SMTC gave none. */
  positionMs: number | null | undefined;
  durationMs?: number | null;
  playing: boolean;
  /** Identity of the track the sample belongs to. */
  trackKey: string | null;
  /** Observation time (monotonic ms). */
  at: number;
}

export type ObserveKind = 'accepted' | 'ignored' | 'slew' | 'seek' | 'reset' | 'rejected';
export interface ObserveResult {
  kind: ObserveKind;
  driftMs: number;
}

/**
 * Optional diagnostics snapshot (1.9.1). Pure read-out of internal state; nothing in the normal UI depends on it, so it
 * stays out of the way unless a developer asks for it (MusicSession.getDiagnostics()).
 */
export interface ClockDiagnostics {
  state: 'idle' | 'playing' | 'paused';
  trackKey: string | null;
  durationMs: number | null;
  /** Observation time of the last ACCEPTED report (monotonic ms), or null when none has been accepted. */
  lastReportAt: number | null;
  /** Milliseconds since the last accepted report; null when there has been none. */
  sinceLastReportMs: number | null;
  /** What the clock currently shows (null when it cannot honestly claim a position). */
  estimatedPositionMs: number | null;
  /** The last position the player actually reported (after clamping), not an estimate. */
  lastConfirmedPositionMs: number | null;
  /** Drift (reported minus predicted) seen on the last accepted report. */
  lastDriftMs: number | null;
  /** How the last report was handled. */
  lastObserveKind: ObserveKind | null;
  /** Correction still being slewed in (signed ms); 0 when none. */
  pendingSlewMs: number;
  quality: ClockQuality;
}

export interface ClockReading {
  /** Best current position, or null when none can honestly be claimed. */
  positionMs: number | null;
  quality: ClockQuality;
  playing: boolean;
}

const validMs = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export class PlaybackClock {
  private trackKey: string | null = null;
  private durationMs: number | null = null;
  private playing = false;
  private anchorPos: number | null = null;
  private anchorAt = 0;
  private lastAcceptedAt = 0;
  /** Pending slew: remaining correction (signed ms) applied linearly over slewMs starting at anchorAt. */
  private slewRemaining = 0;
  private slewMs = SLEW_MS;
  private lastConfirmed: number | null = null;
  private hasAccepted = false;
  private lastDrift: number | null = null;
  private lastKind: ObserveKind | null = null;

  reset(): void {
    this.lastConfirmed = null;
    this.hasAccepted = false;
    this.lastDrift = null;
    this.lastKind = null;
    this.trackKey = null;
    this.durationMs = null;
    this.playing = false;
    this.anchorPos = null;
    this.slewRemaining = 0;
    this.lastAcceptedAt = 0;
  }

  /** Visible position at `at` (no clamping to LOST; see read()). */
  private raw(at: number): number | null {
    if (this.anchorPos === null) return null;
    const dt = Math.max(0, at - this.anchorAt);
    let p = this.anchorPos + (this.playing ? dt : 0);
    if (this.slewRemaining !== 0) p += this.slewRemaining * Math.min(1, dt / this.slewMs);
    return this.clamp(p);
  }

  private clamp(p: number): number {
    const lo = Math.max(0, p);
    return this.durationMs !== null ? Math.min(lo, this.durationMs) : lo;
  }

  /** Re-anchors at the visible position so a new slew starts from what the user currently sees. */
  private rebase(at: number): void {
    const visible = this.raw(at);
    if (visible !== null) {
      this.anchorPos = visible;
      this.anchorAt = at;
      this.slewRemaining = 0;
    }
  }

  observe(s: ClockSample): ObserveResult {
    const result = this.observeInner(s);
    this.lastKind = result.kind;
    if (result.kind !== 'rejected' && result.kind !== 'reset') this.lastDrift = result.driftMs;
    if (result.kind === 'reset' && this.anchorPos !== null) this.lastDrift = 0;
    if (result.kind !== 'rejected' && this.anchorPos !== null && validMs(s.positionMs)) {
      this.hasAccepted = true;
      this.lastConfirmed = this.clamp(s.positionMs);
    }
    return result;
  }

  private observeInner(s: ClockSample): ObserveResult {
    const dur = validMs(s.durationMs) && s.durationMs > 0 ? s.durationMs : null;
    if (s.trackKey === null) {
      this.reset();
      return { kind: 'reset', driftMs: 0 };
    }
    if (s.trackKey !== this.trackKey) {
      this.reset();
      this.trackKey = s.trackKey;
    } else if (this.hasAccepted && s.at < this.lastAcceptedAt) {
      return { kind: 'rejected', driftMs: 0 };
    }
    if (dur !== null) this.durationMs = dur;

    const wasPlaying = this.playing;
    const valid = validMs(s.positionMs) && (this.durationMs === null || s.positionMs <= this.durationMs + DURATION_SLACK_MS);
    if (!valid) {
      // Keep the clock honest about play/pause even without a position; do not touch the anchor otherwise.
      if (wasPlaying !== s.playing && this.anchorPos !== null) {
        this.rebase(s.at);
        this.playing = s.playing;
      } else if (this.anchorPos === null) {
        this.playing = s.playing;
      }
      return { kind: 'rejected', driftMs: 0 };
    }
    const reported = this.clamp(s.positionMs as number);

    if (this.anchorPos === null) {
      this.anchorPos = reported;
      this.anchorAt = s.at;
      this.playing = s.playing;
      this.lastAcceptedAt = s.at;
      return { kind: 'reset', driftMs: 0 };
    }

    const predicted = this.raw(s.at) ?? reported;
    const drift = reported - predicted;
    this.lastAcceptedAt = s.at;

    if (!s.playing) {
      // Paused (or stopped): hold the reported position.
      const moved = Math.abs(drift) > PAUSE_SNAP_MS || wasPlaying;
      this.playing = false;
      if (moved) {
        this.anchorPos = reported;
        this.anchorAt = s.at;
        this.slewRemaining = 0;
        return { kind: Math.abs(drift) > SEEK_MS ? 'seek' : 'accepted', driftMs: drift };
      }
      return { kind: 'ignored', driftMs: drift };
    }

    // Playing.
    if (!wasPlaying) {
      // Resume: continue from the player's position without a visible jump unless it moved a lot.
      this.playing = true;
      this.anchorPos = reported;
      this.anchorAt = s.at;
      this.slewRemaining = 0;
      return { kind: Math.abs(drift) > SEEK_MS ? 'seek' : 'accepted', driftMs: drift };
    }
    const abs = Math.abs(drift);
    if (abs <= DEADBAND_MS) return { kind: 'ignored', driftMs: drift };
    if (abs > SEEK_MS) {
      this.anchorPos = reported;
      this.anchorAt = s.at;
      this.slewRemaining = 0;
      return { kind: 'seek', driftMs: drift };
    }
    this.rebase(s.at);
    const visible = this.anchorPos as number;
    this.slewRemaining = reported - visible;
    this.slewMs = this.slewRemaining < 0 ? Math.max(SLEW_MS, -this.slewRemaining * 2) : SLEW_MS; // never below half speed
    return { kind: 'slew', driftMs: drift };
  }

  read(at: number): ClockReading {
    if (this.anchorPos === null) return { positionMs: null, quality: 'unavailable', playing: false };
    const silence = Math.max(0, at - this.lastAcceptedAt);
    if (this.playing && silence > LOST_MS) {
      return { positionMs: null, quality: 'unavailable', playing: this.playing };
    }
    const quality: ClockQuality = this.playing && silence > STALE_MS ? 'stale' : 'tracking';
    return { positionMs: this.raw(at), quality, playing: this.playing };
  }

  /** Diagnostics read-out at time `at`. Never mutates the clock. */
  diagnostics(at: number): ClockDiagnostics {
    const reading = this.read(at);
    const state: ClockDiagnostics['state'] = this.anchorPos === null ? 'idle' : this.playing ? 'playing' : 'paused';
    return {
      state,
      trackKey: this.trackKey,
      durationMs: this.durationMs,
      lastReportAt: this.hasAccepted ? this.lastAcceptedAt : null,
      sinceLastReportMs: this.hasAccepted ? Math.max(0, at - this.lastAcceptedAt) : null,
      estimatedPositionMs: reading.positionMs,
      lastConfirmedPositionMs: this.lastConfirmed,
      lastDriftMs: this.lastDrift,
      lastObserveKind: this.lastKind,
      pendingSlewMs: this.slewRemaining,
      quality: reading.quality,
    };
  }
}
