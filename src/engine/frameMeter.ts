/**
 * Measures how often frames are actually rendered (2.0.1). Pure and clock-agnostic: callers pass timestamps.
 * Reports null until enough recent frames exist, so a number is only ever shown when it was measured.
 */
export interface FrameStats {
  /** Rendered frames per second over the recent window, or null when there is not enough recent data. */
  fps: number | null;
  /** Longest gap between two consecutive frames in the window (ms), or null. */
  worstFrameMs: number | null;
  /** Frames in the window. */
  frames: number;
}

const WINDOW_MS = 2000;
const MIN_FRAMES = 8;
const MAX_KEPT = 240;

export class FrameMeter {
  private times: number[] = [];

  record(nowMs: number): void {
    if (!Number.isFinite(nowMs)) return;
    const last = this.times[this.times.length - 1];
    if (last !== undefined && nowMs < last) this.times = []; // clock went backwards: start over
    this.times.push(nowMs);
    if (this.times.length > MAX_KEPT) this.times.splice(0, this.times.length - MAX_KEPT);
  }

  reset(): void {
    this.times = [];
  }

  snapshot(nowMs: number): FrameStats {
    const recent = this.times.filter((t) => nowMs - t <= WINDOW_MS);
    if (recent.length < MIN_FRAMES) return { fps: null, worstFrameMs: null, frames: recent.length };
    const span = recent[recent.length - 1] - recent[0];
    if (span <= 0) return { fps: null, worstFrameMs: null, frames: recent.length };
    let worst = 0;
    for (let i = 1; i < recent.length; i++) worst = Math.max(worst, recent[i] - recent[i - 1]);
    return { fps: ((recent.length - 1) * 1000) / span, worstFrameMs: worst, frames: recent.length };
  }
}

/** What the render loop publishes for the diagnostics screen. Written by ConstellationCanvas, read-only elsewhere. */
export const renderStats = {
  meter: new FrameMeter(),
  running: false,
  /** True while the loop is throttled to its idle frame rate (so a low fps is expected, not a fault). */
  idle: false,
  visibleWords: null as number | null,
  particles: null as number | null,
};
