import { useState } from 'react';
import { DEV_SEQUENCES } from '../data/demoLyrics';
import type { TimelineControls } from '../hooks/useLyricsTimeline';
import type { TimelineSnapshot } from '../types/lyrics';

interface Props {
  snapshot: TimelineSnapshot;
  controls: TimelineControls;
}

const SAMPLE_CUSTOM = '0 hello\n0.8 little\n1.6 star\nwithout-timestamp\n3 again';

/** Development-only control panel. Not bundled into production builds. F2 toggles it. */
export default function DevPanel({ snapshot, controls }: Props) {
  const [visible, setVisible] = useState(true);
  const [custom, setCustom] = useState(SAMPLE_CUSTOM);
  const [warnings, setWarnings] = useState<string[]>([]);

  useKeyToggle(() => setVisible((v) => !v));

  if (!visible) return null;

  const loadSequence = (id: string): void => {
    const seq = DEV_SEQUENCES.find((s) => s.id === id);
    if (!seq) return;
    const result = controls.load(seq);
    setWarnings(result.warnings);
    controls.start();
  };

  const applyCustom = (): void => {
    const words = custom
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((line) => {
        const m = line.match(/^(-?\d+(?:\.\d+)?)\s+(.+)$/);
        return m ? { time: Number(m[1]), text: m[2] } : { text: line };
      });
    const result = controls.load({ id: 'custom', title: 'Custom', words });
    setWarnings(result.warnings.length ? result.warnings : result.ok ? [] : ['Invalid data']);
    if (result.ok) controls.start();
  };

  return (
    <aside className="dev-panel" aria-label="Development controls">
      <header>
        <strong>NOCTURNE dev</strong>
        <span>
          {snapshot.state} · {snapshot.revealed}/{snapshot.total}
        </span>
      </header>
      <div className="row">
        <button onClick={controls.start}>Start</button>
        <button onClick={controls.pause}>Pause</button>
        <button onClick={controls.resume}>Resume</button>
        <button onClick={controls.reset}>Reset</button>
      </div>
      <label className="row">
        Speed {snapshot.speed.toFixed(2)}×
        <input
          type="range"
          min={0.25}
          max={3}
          step={0.05}
          value={snapshot.speed}
          onChange={(e) => controls.setSpeed(Number(e.target.value))}
        />
      </label>
      <label className="row">
        Sequence
        <select onChange={(e) => loadSequence(e.target.value)} value={snapshot.sequenceId}>
          {DEV_SEQUENCES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.title}
            </option>
          ))}
        </select>
      </label>
      <textarea value={custom} onChange={(e) => setCustom(e.target.value)} rows={5} spellCheck={false} />
      <div className="row">
        <button onClick={applyCustom}>Play custom (time word)</button>
      </div>
      {warnings.length > 0 && (
        <ul className="warnings">
          {warnings.map((w, i) => (
            <li key={i}>{w}</li>
          ))}
        </ul>
      )}
      <small>F2 hides this panel</small>
    </aside>
  );
}

import { useEffect } from 'react';
function useKeyToggle(onToggle: () => void): void {
  useEffect(() => {
    const handler = (e: KeyboardEvent): void => {
      if (e.key === 'F2') onToggle();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onToggle]);
}
