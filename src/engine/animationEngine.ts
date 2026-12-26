/** Small, dependency-free animation toolkit: easings, progress helpers and a managed rAF loop. */

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOutSine = (t: number): number => -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
export const easeOutBack = (t: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Advance a 0..1 progress value by `dtMs` over `durationMs`. */
export const advance = (progress: number, dtMs: number, durationMs: number): number =>
  durationMs <= 0 ? 1 : Math.min(1, progress + dtMs / durationMs);

/** Frame rate once everything has settled and only the (very slow, low-amplitude) twinkle remains. */
export const IDLE_FPS = 15;

/**
 * requestAnimationFrame wrapper with delta clamping, optional FPS cap (used to idle at
 * 30 fps once everything has settled), pause-while-hidden and guaranteed cleanup.
 */
export class FrameLoop {
  private raf = 0;
  private running = false;
  private lastRender = 0;
  private maxFps: number | null = null;
  private errorStreak = 0;

  constructor(
    private readonly callback: (dtMs: number, nowMs: number, rawDtMs: number) => void,
    private readonly maxDeltaMs = 64,
    private readonly maxRawDeltaMs = 250,
  ) {}

  get isRunning(): boolean {
    return this.running;
  }

  setMaxFps(fps: number | null): void {
    this.maxFps = fps;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.errorStreak = 0;
    this.lastRender = performance.now();
    document.addEventListener('visibilitychange', this.onVisibility);
    if (!document.hidden) this.schedule();
  }

  stop(): void {
    this.running = false;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private schedule(): void {
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.raf = 0;
    if (!this.running) return;
    if (this.maxFps) {
      const minInterval = 1000 / this.maxFps;
      if (now - this.lastRender < minInterval - 2) {
        this.schedule();
        return;
      }
    }
    const raw = Math.max(0, now - this.lastRender);
    // `dt` is clamped so visuals never jump after a hitch; `raw` (generously clamped) lets the
    // timeline stay on wall-clock time so word timing does not drift when frames are dropped.
    const dt = Math.min(this.maxDeltaMs, raw);
    this.lastRender = now;
    try {
      this.callback(dt, now, Math.min(this.maxRawDeltaMs, raw));
      this.errorStreak = 0;
    } catch (error) {
      console.error('[NOCTURNE] frame error', error);
      if (++this.errorStreak >= 5) {
        console.error('[NOCTURNE] too many consecutive frame errors, stopping loop');
        this.stop();
        return;
      }
    }
    if (this.running) this.schedule();
  };

  private onVisibility = (): void => {
    if (document.hidden) {
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else if (this.running && !this.raf) {
      this.lastRender = performance.now();
      this.schedule();
    }
  };
}
