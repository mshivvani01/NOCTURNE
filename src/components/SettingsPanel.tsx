import { useDialogFocus } from '../hooks/useDialogFocus';
import { useEffect, useState, useRef } from 'react';
import type { RemoteProviderStatus } from '../../electron/lyrics/lyricsProtocol';
import type { BorderIntensity, BorderSpeed, CornerEmphasis } from '../services/settings';
import type { LyricsServices } from '../hooks/useMusicSession';

interface Props {
  services: LyricsServices;
  onImport: () => void;
  onLibrary: () => void;
  onDiagnostics: () => void;
  onClose: () => void;
}

/** Minimal settings: automatic discovery switch, online providers, local lyrics library, cache, manual import. */
export function SettingsPanel({ services, onImport, onLibrary, onDiagnostics, onClose }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef);
  const { settings, library, cache, remote } = services;
  const [, force] = useState(0);
  const rerender = (): void => force((n) => n + 1);
  const [providers, setProviders] = useState<RemoteProviderStatus[] | null>(null);
  const [cleared, setCleared] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void remote.refreshProviders().then((p) => {
      if (alive) setProviders(p);
    });
    return () => {
      alive = false;
    };
  }, [remote]);

  const s = settings.get();
  const entries = library.list();
  const stats = cache.stats();

  return (
    <div className="import-backdrop" role="presentation">
      <section className="import-panel" role="dialog" aria-modal="true" aria-label="Settings" ref={dialogRef} tabIndex={-1}>
        <h2>Settings</h2>

        <h3 className="set-h">Lyrics source</h3>
        <p className="import-note">Online lyrics lookup is unavailable in this public beta while provider permissions are being reviewed. Playback metadata remains on this device. Import authorized .lrc or .txt files below; matching local lyrics follow Spotify automatically.</p>
        {providers === null && <p className="import-note">Checking providers…</p>}
        {providers !== null && <p className="import-note">Online providers: {providers.length}</p>}

        <h3 className="set-h">Local lyrics library</h3>
        <p className="import-note">
          {entries.length === 0 ? 'Empty.' : `${entries.length} song${entries.length === 1 ? '' : 's'}.`} Stored only on this computer, in NOCTURNE&apos;s app data folder (Local Storage). Kept when you upgrade or uninstall; use Save backup in the library to keep a copy elsewhere.
        </p>
        {removeError && (
          <p className="import-note" role="alert">
            {removeError}
          </p>
        )}
        {entries.length > 0 && (
          <ul className="set-list">
            {entries.map((e) => (
              <li key={e.id}>
                <span>
                  {[e.meta.title, e.meta.artist].filter(Boolean).join(' · ')} <small className="set-small">{e.kind === 'lrc' ? 'LRC' : 'Text'}</small>
                </span>
                <button
                  type="button"
                  className="np-link"
                  onClick={() => {
                    const res = library.remove(e.id);
                    setRemoveError(res.ok ? null : res.error);
                    rerender();
                  }}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="import-actions set-actions">
          <button type="button" className="import-btn is-quiet" onClick={onImport}>
            Import lyrics…
          </button>
          <button type="button" className="import-btn is-quiet" onClick={onLibrary}>
            Manage library…
          </button>
        </div>
        <p className="import-note">Importing lyrics for a song that is already in the library replaces them.</p>

        <h3 className="set-h">Cache</h3>
        <p className="import-note">
          Online lookup is disabled in this beta. Cached search results: {stats.metadata} · cached lyric texts: {stats.text}.
        </p>
        <div className="import-actions set-actions">
          <button
            type="button"
            className="import-btn is-quiet"
            onClick={() => {
              cache.clear();
              setCleared(true);
              rerender();
            }}
          >
            {cleared ? 'Cache cleared' : 'Clear cache'}
          </button>
        </div>

        <h3 className="set-h">Advanced synchronization &amp; language</h3>
        <label className="import-check">
          <input
            type="checkbox"
            checked={s.englishOnly}
            onChange={(e) => {
              settings.update({ englishOnly: e.target.checked });
              rerender();
            }}
          />
          English-only lyrics policy (recommended)
        </label>
        <label className="import-note" style={{ display: 'block', marginTop: '0.5rem' }}>
          Timing offset: {s.timingOffsetMs > 0 ? `+${s.timingOffsetMs}` : s.timingOffsetMs} ms
          <input
            type="range"
            min={-2000}
            max={2000}
            step={50}
            value={s.timingOffsetMs}
            onChange={(e) => {
              settings.update({ timingOffsetMs: Number(e.target.value) });
              rerender();
            }}
            style={{ width: '100%', marginTop: '0.25rem' }}
          />
        </label>
        {s.timingOffsetMs !== 0 && (
          <div className="import-actions set-actions">
            <button
              type="button"
              className="import-btn is-quiet"
              onClick={() => {
                settings.update({ timingOffsetMs: 0 });
                rerender();
              }}
            >
              Reset timing offset
            </button>
          </div>
        )}
        <label className="import-note" style={{ display: 'block', marginTop: '0.5rem' }}>
          Auto-match confidence threshold: {Math.round(s.autoAcceptThreshold * 100)}%
          <input
            type="range"
            min={75}
            max={98}
            step={1}
            value={Math.round(s.autoAcceptThreshold * 100)}
            onChange={(e) => {
              settings.update({ autoAcceptThreshold: Number(e.target.value) / 100 });
              rerender();
            }}
            style={{ width: '100%', marginTop: '0.25rem' }}
          />
        </label>


        <h3 className="set-h">Visuals &amp; cinematic mode</h3>
        <label className="import-check">
          <input
            type="checkbox"
            checked={s.borderGlowEnabled}
            onChange={(e) => {
              settings.update({ borderGlowEnabled: e.target.checked });
              rerender();
            }}
          />
          Animated flowing border light
        </label>
        <label className="set-row">
          <span>Border intensity</span>
          <select
            className="set-select"
            value={s.borderIntensity}
            disabled={!s.borderGlowEnabled}
            onChange={(e) => {
              settings.update({ borderIntensity: e.target.value as BorderIntensity });
              rerender();
            }}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        <label className="set-row">
          <span>Motion speed</span>
          <select
            className="set-select"
            value={s.borderSpeed}
            disabled={!s.borderGlowEnabled}
            onChange={(e) => {
              settings.update({ borderSpeed: e.target.value as BorderSpeed });
              rerender();
            }}
          >
            <option value="slow">Slow</option>
            <option value="normal">Normal</option>
            <option value="fast">Fast</option>
          </select>
        </label>
        <label className="set-row">
          <span>Corner emphasis</span>
          <select
            className="set-select"
            value={s.cornerEmphasis}
            disabled={!s.borderGlowEnabled}
            onChange={(e) => {
              settings.update({ cornerEmphasis: e.target.value as CornerEmphasis });
              rerender();
            }}
          >
            <option value="subtle">Subtle</option>
            <option value="standard">Standard</option>
            <option value="strong">Strong</option>
          </select>
        </label>
        <label className="import-check">
          <input
            type="checkbox"
            checked={s.cinematicMode}
            onChange={(e) => {
              settings.update({ cinematicMode: e.target.checked });
              rerender();
            }}
          />
          Cinematic mode (soften overlay chrome while playing; F11 for fullscreen)
        </label>
        <p className="import-note">Reduced-motion preferences in Windows are automatically respected.</p>

        <h3 className="set-h">Diagnostics</h3>
        <div className="import-actions set-actions">
          <button type="button" className="import-btn is-quiet" onClick={onDiagnostics}>
            Open diagnostics…
          </button>
        </div>

        <div className="import-actions">
          <button type="button" className="import-btn" onClick={onClose}>
            Close
          </button>
        </div>
      </section>
    </div>
  );
}
