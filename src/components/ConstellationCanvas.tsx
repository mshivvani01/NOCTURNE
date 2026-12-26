import { useEffect, useRef } from 'react';
import { FrameLoop, IDLE_FPS, clamp } from '../engine/animationEngine';
import { renderStats } from '../engine/frameMeter';
import type { ConstellationEngine } from '../engine/constellationEngine';
import type { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';

interface Props {
  engine: ConstellationEngine;
  timeline: LyricsTimelineEngine;
  /** When false the animation loop is stopped and released. */
  running: boolean;
  onInitError?: (message: string) => void;
}

/**
 * The only place that runs the animation loop. Per frame it advances the timeline
 * and the constellation and draws, entirely outside React's render cycle.
 */
export function ConstellationCanvas({ engine, timeline, running, onInitError }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !running) return;

    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext('2d', { alpha: false });
    } catch (error) {
      console.error('[NOCTURNE] canvas getContext failed', error);
    }
    if (!ctx) {
      onInitError?.('NOCTURNE could not start its drawing surface. Press Esc to close.');
      return;
    }
    const g: CanvasRenderingContext2D = ctx;

    let lastW = 0;
    let lastH = 0;
    let lastDpr = 0;
    const resize = (): void => {
      const rect = canvas.getBoundingClientRect();
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2.5);
      const w = Math.max(1, Math.round(rect.width));
      const h = Math.max(1, Math.round(rect.height));
      // Re-assigning canvas.width clears the bitmap and reallocates it, so only do it when something changed.
      if (w === lastW && h === lastH && dpr === lastDpr) return;
      lastW = w;
      lastH = h;
      lastDpr = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.setDpr(dpr);
      engine.resize(w, h);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    // Moving the window between monitors changes devicePixelRatio without changing the CSS size.
    let dprQuery: MediaQueryList | null = null;
    const watchDpr = (): void => {
      dprQuery?.removeEventListener('change', onDprChange);
      dprQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
      dprQuery.addEventListener('change', onDprChange);
    };
    const onDprChange = (): void => {
      resize();
      watchDpr();
    };
    watchDpr();

    // Respect the OS reduced-motion preference (and follow it if it changes while running).
    const motionQuery = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const onMotionChange = (): void => engine.setReducedMotion(motionQuery?.matches === true);
    onMotionChange();
    motionQuery?.addEventListener('change', onMotionChange);

    const loop = new FrameLoop((dt, now, rawDt) => {
      timeline.update(rawDt);
      engine.update(dt * clamp(timeline.speed, 0.5, 2.5));
      engine.draw(g);
      const settled = engine.isSettled();
      loop.setMaxFps(settled ? IDLE_FPS : null);
      renderStats.meter.record(now);
      renderStats.idle = settled;
      renderStats.visibleWords = engine.visibleCount();
      renderStats.particles = engine.particleCount();
    });
    renderStats.meter.reset();
    renderStats.running = true;
    loop.start();

    return () => {
      renderStats.running = false;
      loop.stop();
      observer.disconnect();
      dprQuery?.removeEventListener('change', onDprChange);
      motionQuery?.removeEventListener('change', onMotionChange);
    };
  }, [engine, timeline, running, onInitError]);

  return <canvas ref={canvasRef} className="constellation-canvas" aria-hidden="true" />;
}
