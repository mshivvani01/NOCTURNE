import { useEffect, useState } from 'react';
import type { LyricsCandidate } from '../providers/lyrics/types';
import type { MusicViewState } from '../services/musicSession';
import { nowPlayingView } from '../services/nowPlayingView';

interface Props {
  state: MusicViewState;
  emphasized: boolean;
  onChoose: (candidate: LyricsCandidate) => void;
  onImport: () => void;
  onSettings: () => void;
  onReturnToDemo: () => void;
}

/** Quiet "now playing" readout: text only, no artwork, no player chrome. Never shows details that Windows did not provide. */
export function NowPlaying({ state, emphasized, onChoose, onImport, onSettings, onReturnToDemo }: Props) {
  const [now, setNow] = useState(() => performance.now());
  const playing = state.media.presence === 'active' && state.media.status === 'playing';

  // Re-render once a second while playing so the position advances; otherwise the view is static.
  useEffect(() => {
    setNow(performance.now());
    if (!playing) return;
    const id = window.setInterval(() => setNow(performance.now()), 1000);
    return () => window.clearInterval(id);
  }, [playing, state.media]);

  const view = nowPlayingView(state, now);
  const canImport = state.media.presence === 'active';

  return (
    <aside className={`nowplaying${emphasized ? ' is-active' : ''}`} aria-label="Now playing" aria-live="polite">
      <p className="np-meta">{view.connection}</p>
      <p className={`np-headline${view.hasTrack ? '' : ' np-muted'}`}>{view.headline}</p>
      {view.detail && <p className="np-detail">{view.detail}</p>}
      {view.playback && <p className="np-meta">{view.playback}</p>}
      {view.lyrics && <p className="np-lyrics">{view.lyrics}</p>}
      {view.credit && (
        <p className="np-credit" title={view.credit}>
          {view.credit}
        </p>
      )}
      {state.lyrics.phase === 'choose' && (
        <ul className="np-choices">
          {state.lyrics.candidates.map((c) => (
            <li key={`${c.providerId}:${c.id}`}>
              <button type="button" className="np-link" onClick={() => onChoose(c)}>
                {[c.meta.title, c.meta.artist].filter(Boolean).join(' · ')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="np-actions">
        {canImport && (state.lyrics.phase === 'missing' || state.lyrics.phase === 'not-configured' || state.lyrics.phase === 'choose' || state.lyrics.phase === 'error' || state.lyrics.phase === 'unavailable') && (
          <button type="button" className="np-link" onClick={onImport}>
            Import lyrics…
          </button>
        )}
        <button type="button" className="np-link" onClick={onSettings}>
          Settings
        </button>
        {state.source === 'music' && (
          <button type="button" className="np-link" onClick={onReturnToDemo}>
            Use demo
          </button>
        )}
      </div>
    </aside>
  );
}
