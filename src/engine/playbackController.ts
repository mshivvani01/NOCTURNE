import type { LyricsTimelineEngine } from './lyricsTimelineEngine';
import type { TimelineState } from '../types/lyrics';

/**
 * Demo playback engine (Phase 1.5). A thin, DOM-free controller over the LyricsTimelineEngine that
 * gives the UI exactly the verbs it needs. It knows nothing about stars, Electron or any music service.
 */
export interface PlaybackProgress {
  state: TimelineState;
  elapsedS: number;
  durationS: number;
  /** 0..1 */
  fraction: number;
}

export type PrimaryAction = 'play' | 'pause' | 'resume' | 'replay';

/** What the main button does (and is labelled) in each state. */
export function primaryAction(state: TimelineState): PrimaryAction {
  switch (state) {
    case 'playing':
      return 'pause';
    case 'paused':
      return 'resume';
    case 'complete':
      return 'replay';
    default:
      return 'play';
  }
}

/** m:ss (hours are never needed for a demo; 61 min => 61:00). Invalid input renders as 0:00. */
export function formatClock(seconds: number): string {
  const total = Number.isFinite(seconds) && seconds > 0 ? Math.floor(seconds) : 0;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export class PlaybackController {
  constructor(private readonly timeline: LyricsTimelineEngine) {}

  /** idle/complete: start from the beginning; paused: resume; playing: no-op. */
  play(): void {
    const { state } = this.timeline.getSnapshot();
    if (state === 'paused') this.timeline.resume();
    else if (state === 'idle' || state === 'complete') this.timeline.start();
  }

  /** Freezes the clock; the constellation and revealed words stay exactly as they are. */
  pause(): void {
    this.timeline.pause();
  }

  toggle(): void {
    if (this.timeline.getSnapshot().state === 'playing') this.pause();
    else this.play();
  }

  /** Back to 0:00 and playing again. */
  restart(): void {
    this.timeline.start();
  }

  getProgress(): PlaybackProgress {
    const snap = this.timeline.getSnapshot();
    const durationS = snap.duration;
    const elapsedS = snap.state === 'complete' ? durationS : this.timeline.getTime();
    return { state: snap.state, elapsedS, durationS, fraction: durationS > 0 ? Math.min(1, Math.max(0, elapsedS / durationS)) : 0 };
  }
}
