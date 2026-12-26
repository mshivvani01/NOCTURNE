import { useEffect, useRef } from 'react';
import { formatClock, primaryAction } from '../engine/playbackController';
import type { PlaybackController } from '../engine/playbackController';
import type { TimelineSnapshot } from '../types/lyrics';

interface Props {
  controller: PlaybackController;
  snapshot: TimelineSnapshot;
  emphasized: boolean;
}

const LABELS = { play: 'Play', pause: 'Pause', resume: 'Resume', replay: 'Replay' } as const;
const STATUS = { idle: 'Ready', playing: 'Playing', paused: 'Paused', complete: 'Completed' } as const;

/**
 * Discreet demo transport: play/pause, restart, progress, elapsed / total.
 * Progress is written straight to the DOM from a rAF loop (no React render per frame).
 */
export function PlaybackBar({ controller, snapshot, emphasized }: Props) {
  const fillRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const elapsedRef = useRef<HTMLSpanElement>(null);

  const action = primaryAction(snapshot.state);
  const total = formatClock(snapshot.duration);

  useEffect(() => {
    let raf = 0;
    let lastText = '';
    const tick = (): void => {
      const p = controller.getProgress();
      if (fillRef.current) fillRef.current.style.transform = `scaleX(${p.fraction})`;
      const text = formatClock(p.elapsedS);
      if (text !== lastText) {
        lastText = text;
        if (elapsedRef.current) elapsedRef.current.textContent = text;
        barRef.current?.setAttribute('aria-valuenow', String(Math.round(p.fraction * 100)));
        barRef.current?.setAttribute('aria-valuetext', `${text} of ${formatClock(p.durationS)}`);
      }
      raf = window.requestAnimationFrame(tick);
    };
    tick();
    return () => window.cancelAnimationFrame(raf);
  }, [controller]);

  return (
    <section className={`playbar${emphasized ? ' is-active' : ''}`} aria-label="Demo playback">
      <div className="playbar-row">
        <button
          type="button"
          className="pb-button pb-primary"
          aria-label={LABELS[action]}
          title={`${LABELS[action]} (Space)`}
          onClick={() => controller.toggle()}
        >
          {action === 'pause' ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 3.5v9M10.5 3.5v9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
            </svg>
          ) : action === 'replay' ? (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3.2 8a4.8 4.8 0 1 0 1.5-3.5M3 2.5v2.6h2.6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5 3.2v9.6L13 8z" fill="currentColor" />
            </svg>
          )}
        </button>
        <button type="button" className="pb-button" aria-label="Restart" title="Restart from the beginning" onClick={() => controller.restart()}>
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 3v10M13 3.2v9.6L6.5 8z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" fill="none" />
          </svg>
        </button>
        <span className="pb-time" aria-hidden="true">
          <span ref={elapsedRef}>0:00</span>
        </span>
        <div
          ref={barRef}
          className="pb-progress"
          role="progressbar"
          aria-label="Demo progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
          aria-valuetext={`0:00 of ${total}`}
        >
          <div ref={fillRef} className="pb-progress-fill" />
        </div>
        <span className="pb-time pb-total" aria-hidden="true">
          {total}
        </span>
      </div>
      <p className="pb-caption" data-state={snapshot.state}>
        <span className="pb-badge">Demo</span>
        <span>{STATUS[snapshot.state]}</span>
        <span className="pb-sep">·</span>
        <span>built-in words · no music connected</span>
      </p>
    </section>
  );
}
