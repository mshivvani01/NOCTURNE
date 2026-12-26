import { useDialogFocus } from '../hooks/useDialogFocus';
import { useState, useRef } from 'react';
import { DEFAULT_PACE_WPM, MAX_PACE_WPM, MIN_PACE_WPM } from '../services/timeline/lyricsToTimeline';
import { parseLyricsImportResponse } from '../../electron/lyricsFile';
import { buildImportPreview } from '../services/lyrics/importPreview';
import type { ImportPreview } from '../services/lyrics/importPreview';
import { timingLabel } from '../services/nowPlayingView';
import type { ImportRequest } from '../services/musicSession';
import type { MediaInfo } from '../types/media';

interface Props {
  current: MediaInfo | null;
  onSave: (req: ImportRequest) => Promise<{ ok: true } | { ok: false; error: string }>;
  onClose: () => void;
}

type Picked = { fileName: string; text: string };

/** Minimal import workflow: choose file (native dialog) -> preview -> confirm/correct the song -> save. */
export function LyricsImportPanel({ current, onSave, onClose }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [pace, setPace] = useState(DEFAULT_PACE_WPM);
  const [forCurrent, setForCurrent] = useState(true);
  const [busy, setBusy] = useState(false);

  const choose = async (): Promise<void> => {
    setError(null);
    if (!window.nocturne?.importLyricsFile) {
      setError('File import is only available in the NOCTURNE desktop app.');
      return;
    }
    setBusy(true);
    try {
      const res = parseLyricsImportResponse(await window.nocturne.importLyricsFile());
      if (res === null) {
        setError('The file could not be imported.');
        return;
      }
      if ('canceled' in res) return;
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const p = buildImportPreview(res.fileName, res.text);
      setPicked({ fileName: res.fileName, text: res.text });
      setPreview(p);
      setTitle(p.meta.title ?? current?.title ?? '');
      setArtist(p.meta.artist ?? current?.artist ?? '');
      if (!p.ok) setError(p.errors.join(' '));
    } catch {
      setError('The file could not be imported.');
    } finally {
      setBusy(false);
    }
  };

  const save = async (): Promise<void> => {
    if (!picked || !preview?.ok) return;
    setBusy(true);
    const res = await onSave({
      kind: preview.kind,
      text: picked.text,
      meta: { title, artist: artist || undefined, album: preview.meta.album, durationMs: preview.meta.durationMs },
      paceWpm: preview.kind === 'txt' ? pace : undefined,
      useForCurrentTrack: forCurrent,
    });
    setBusy(false);
    if (res.ok) onClose();
    else setError(res.error);
  };

  return (
    <div className="import-backdrop" role="presentation">
      <section className="import-panel" role="dialog" aria-modal="true" aria-label="Import lyrics" ref={dialogRef} tabIndex={-1}>
        <h2>Import lyrics</h2>
        <p className="import-note">Use only lyrics you are allowed to use. Files stay on this computer.</p>
        {!picked && (
          <button type="button" className="import-btn" onClick={() => void choose()} disabled={busy}>
            Choose .lrc or .txt file…
          </button>
        )}
        {error && (
          <p className="import-error" role="alert">
            {error}
          </p>
        )}
        {preview?.ok && (
          <>
            <p className="import-mode">
              {preview.kind === 'lrc' ? 'LRC' : 'Plain text'} · {preview.wordCount} words · {timingLabel(preview.timingMode)}
            </p>
            <ol className="import-preview">
              {preview.previewLines.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ol>
            {preview.warnings.map((w) => (
              <p key={w} className="import-warn">
                {w}
              </p>
            ))}
            <label className="import-field">
              <span>Song title</span>
              <input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="import-field">
              <span>Artist</span>
              <input value={artist} maxLength={200} onChange={(e) => setArtist(e.target.value)} />
            </label>
            {preview.kind === 'txt' && (
              <label className="import-field">
                <span>Pace (words per minute): plain text has no timing</span>
                <input type="number" min={MIN_PACE_WPM} max={MAX_PACE_WPM} value={pace} onChange={(e) => setPace(Number(e.target.value) || DEFAULT_PACE_WPM)} />
              </label>
            )}
            {current?.title && (
              <label className="import-check">
                <input type="checkbox" checked={forCurrent} onChange={(e) => setForCurrent(e.target.checked)} />
                <span>Use for the song playing now ({current.title})</span>
              </label>
            )}
          </>
        )}
        <div className="import-actions">
          <button type="button" className="import-btn is-quiet" onClick={onClose}>
            Cancel
          </button>
          {preview?.ok && (
            <button type="button" className="import-btn" onClick={() => void save()} disabled={busy || !title.trim()}>
              Save lyrics
            </button>
          )}
          {picked && (
            <button type="button" className="import-btn is-quiet" onClick={() => void choose()} disabled={busy}>
              Choose another
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
