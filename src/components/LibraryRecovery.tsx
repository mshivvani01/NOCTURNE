import { useEffect, useMemo, useRef, useState } from 'react';
import { useEscapeLayer } from '../hooks/useEscapeLayer';
import type { BackupInfo, LyricsLibrary, MergeResult, RecoveryPreview, RecoveryRow } from '../services/lyrics/lyricsLibrary';

/** Where recovered lyrics come from: a copy NOCTURNE set aside (by index), or the text of a backup file the user opened. */
export type RecoverySource = { kind: 'copy'; index: number } | { kind: 'file'; text: string };

interface Props {
  library: LyricsLibrary;
  /** When set, the flow starts at the preview of this source (used by "Restore backup…"). */
  initial?: RecoverySource;
  /** Called when the flow closes. `changed` is true when lyrics were added, so the caller refreshes its list. */
  onClose: (changed: boolean, message: string | null) => void;
}

const STATUS_LABEL: Record<RecoveryRow['status'], string> = {
  new: 'Will be added',
  'already-present': 'Already in your library (kept as is)',
  invalid: 'Unreadable (cannot be added)',
  'no-room': 'No room (library is full)',
};
const BACKUP_STATUS_LABEL: Record<BackupInfo['status'], string> = {
  readable: 'Readable',
  salvaged: 'Partly damaged; readable entries found',
  unreadable: 'Nothing readable',
};
const MAX_ROWS_SHOWN = 100;
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

function resultMessage(r: Extract<MergeResult, { ok: true }>): string {
  if (r.added === 0) return 'Nothing was added. Your library was not changed.';
  const parts = [`Added ${plural(r.added, 'entry', 'entries')} to your library. Existing entries were not changed.`];
  const skipped: string[] = [];
  if (r.alreadyPresent) skipped.push(`${r.alreadyPresent} already present`);
  if (r.invalid) skipped.push(`${r.invalid} unreadable`);
  if (r.noRoom) skipped.push(`${r.noRoom} without room`);
  if (skipped.length) parts.push(`Not added: ${skipped.join(', ')}.`);
  if (r.keysSkipped) parts.push(`${plural(r.keysSkipped, 'song association was', 'song associations were')} left with your existing entries.`);
  if (r.looksDuplicate) parts.push(`${plural(r.looksDuplicate, 'recovered entry has', 'recovered entries have')} lyrics identical to another entry; review them under possible duplicates.`);
  if (r.canUndo) parts.push('You can undo this.');
  return parts.join(' ');
}

/**
 * Library recovery (2.1.0): inspect the unreadable copies NOCTURNE set aside (or a backup file), preview exactly what
 * would be added, confirm, and see an honest result. It only ever adds entries; it never replaces or removes anything.
 */
export function LibraryRecovery({ library, initial, onClose }: Props) {
  const [source, setSource] = useState<RecoverySource | null>(initial ?? null);
  const [result, setResult] = useState<{ message: string; changed: boolean; error: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [backupsVersion, setBackupsVersion] = useState(0);
  /** 2.2.0: entries the user un-ticked. Everything addable is ticked by default (hidden rows past the display limit stay included). */
  const [excluded, setExcluded] = useState<ReadonlySet<string>>(new Set());

  // 2.3.0 (NOC-230-02): when the step changes, the control that was clicked unmounts and focus would fall to <body>.
  // Focus moves to the new step's container instead (it is announced by its group name).
  const viewRef = useRef<HTMLDivElement>(null);
  const viewKey = result ? 'result' : source ? 'preview' : 'list';
  useEffect(() => {
    viewRef.current?.focus({ preventScroll: true });
  }, [viewKey]);

  const backups = useMemo(() => library.inspectBackups(), [library, backupsVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const rawOf = (s: RecoverySource): string | null => (s.kind === 'file' ? s.text : library.backupText(s.index));
  const preview: RecoveryPreview | { ok: false; error: string } | null = useMemo(() => {
    if (!source || result) return null;
    const raw = rawOf(source);
    return raw === null ? { ok: false as const, error: 'That copy is no longer available.' } : library.previewRecovery(raw);
  }, [source, result, library]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape steps back one level: result/preview -> list -> close. Nothing is applied by Escape.
  useEscapeLayer(true, () => {
    if (result) onClose(result.changed, result.message);
    else if (source && !initial) setSource(null);
    else onClose(false, null);
    return true;
  });

  const confirm = (): void => {
    if (!source) return;
    const raw = rawOf(source);
    if (raw === null) return setResult({ message: 'That copy is no longer available. Nothing was changed.', changed: false, error: true });
    const addableIds = preview && preview.ok ? preview.rows.filter((x) => x.status === 'new').map((x) => x.id) : [];
    const r = library.mergeFrom(raw, new Set(addableIds.filter((id) => !excluded.has(id))));
    setResult(r.ok ? { message: resultMessage(r), changed: r.added > 0, error: false } : { message: r.error, changed: false, error: true });
  };

  const saveCopy = async (index: number): Promise<void> => {
    const json = library.exportBackupCopy(index);
    if (!json) return setNote('There is nothing readable in this copy to save.');
    if (!window.nocturne?.saveLibraryBackup) return setNote('Saving a copy is only available in the NOCTURNE desktop app.');
    setBusy(true);
    try {
      const res = (await window.nocturne.saveLibraryBackup(json)) as { ok?: boolean; canceled?: boolean; error?: string };
      if (res.canceled) setNote(null);
      else setNote(res.ok ? 'A clean copy of the readable lyrics was saved to the file you chose.' : (res.error ?? 'The copy could not be saved.'));
    } finally {
      setBusy(false);
      setBackupsVersion((v) => v + 1);
    }
  };

  if (result) {
    return (
      <div className="lib-detail" ref={viewRef} tabIndex={-1} role="group" aria-label="Recovery result">
        <h3 className="set-h">{result.error ? 'Recovery did not complete' : 'Recovery finished'}</h3>
        <p className="import-note" role={result.error ? 'alert' : 'status'}>
          {result.message}
        </p>
        <div className="import-actions set-actions">
          <button type="button" className="import-btn" onClick={() => onClose(result.changed, result.message)}>
            Back to library
          </button>
        </div>
      </div>
    );
  }

  if (source && preview) {
    if (!preview.ok) {
      return (
        <div className="lib-detail" ref={viewRef} tabIndex={-1} role="group" aria-label="Recovery preview">
          <h3 className="set-h">This copy cannot be recovered</h3>
          <p className="import-note" role="alert">
            {preview.error} Nothing was changed.
          </p>
          <div className="import-actions set-actions">
            <button type="button" className="import-btn is-quiet" onClick={() => (initial ? onClose(false, null) : setSource(null))}>
              Back
            </button>
          </div>
        </div>
      );
    }
    const shown = preview.rows.slice(0, MAX_ROWS_SHOWN);
    const selectedCount = preview.rows.filter((r) => r.status === 'new' && !excluded.has(r.id)).length;
    const toggle = (id: string): void => setExcluded((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    const setAll = (on: boolean): void => setExcluded(on ? new Set() : new Set(preview.rows.filter((r) => r.status === 'new').map((r) => r.id)));
    return (
      <div className="lib-detail" ref={viewRef} tabIndex={-1} role="group" aria-label="Recovery preview">
        <h3 className="set-h">Review before recovering</h3>
        <p className="import-note">
          {preview.salvaged ? 'This copy is damaged; only the entries that could be read completely are listed. ' : ''}
          {plural(preview.total, 'entry', 'entries')} found: {preview.addable} to add, {preview.alreadyPresent} already present, {preview.invalid} unreadable
          {preview.noRoom > 0 ? `, ${preview.noRoom} without room (the library holds at most 200 entries)` : ''}.
        </p>
        {preview.looksDuplicate > 0 && <p className="import-note">{plural(preview.looksDuplicate, 'entry has', 'entries have')} lyrics identical to another entry. They can still be added and reviewed afterwards.</p>}
        {preview.addable > 0 && (
          <div className="import-actions set-actions">
            <button type="button" className="np-link" onClick={() => setAll(true)}>Select all</button>
            <button type="button" className="np-link" onClick={() => setAll(false)}>Select none</button>
            <span className="set-small" role="status" aria-live="polite">{selectedCount} of {preview.addable} selected</span>
          </div>
        )}
        <ul className="set-list lib-list" aria-label="Entries found in this copy">
          {shown.map((r, i) => (
            <li key={`${r.id}-${i}`}>
              {r.status === 'new' && (
                <input
                  type="checkbox"
                  checked={!excluded.has(r.id)}
                  onChange={() => toggle(r.id)}
                  aria-label={`Restore ${[r.title, r.artist].filter(Boolean).join(' by ') || 'Untitled'}`}
                />
              )}
              <span>
                {[r.title, r.artist].filter(Boolean).join(' · ') || 'Untitled'}
                <small className="set-small">{r.kind ? `${r.kind === 'lrc' ? 'LRC' : 'Text'} · ` : ''}{STATUS_LABEL[r.status]}{r.looksDuplicate ? ' · identical lyrics exist' : ''}</small>
              </span>
            </li>
          ))}
        </ul>
        {preview.rows.length > shown.length && <p className="import-note">Showing the first {MAX_ROWS_SHOWN} of {preview.rows.length}. Entries beyond this list are included unless you choose “Select none”.</p>}
        <p className="import-note">Confirming only adds the ticked entries marked “Will be added”. Your current entries are not replaced, changed or removed, and this can be undone.</p>
        <div className="import-actions set-actions">
          <button type="button" className="import-btn" disabled={selectedCount === 0} onClick={confirm}>
            {preview.addable === 0 ? 'Nothing to add' : selectedCount === 0 ? 'Select entries to add' : `Add ${plural(selectedCount, 'entry', 'entries')} to my library`}
          </button>
          <button type="button" className="import-btn is-quiet" onClick={() => (initial ? onClose(false, null) : setSource(null))}>
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="lib-detail" ref={viewRef} tabIndex={-1} role="group" aria-label="Recover lyrics">
      <h3 className="set-h">Recover lyrics</h3>
      <p className="import-note">
        When saved lyrics cannot be read, NOCTURNE keeps the original on this computer instead of deleting it. Pick a copy to look inside. Nothing changes until you confirm.
      </p>
      {backups.length === 0 ? (
        <p className="import-note">No set-aside copies exist. Your library has not needed recovery.</p>
      ) : (
        <ul className="set-list lib-list" aria-label="Set-aside copies">
          {backups.map((b) => (
            <li key={b.index}>
              <span>
                {b.index === 0 ? 'Newest copy' : `Older copy ${b.index}`}
                <small className="set-small">
                  {BACKUP_STATUS_LABEL[b.status]} · {plural(b.validEntries, 'readable entry', 'readable entries')}
                  {b.invalidEntries > 0 ? ` · ${b.invalidEntries} unreadable` : ''} · {Math.max(1, Math.round(b.chars / 1024))} KB
                </small>
                {b.titles.length > 0 && <small className="set-small">{b.titles.join(', ')}</small>}
              </span>
              <span className="lib-actions">
                <button type="button" className="np-link" disabled={b.status === 'unreadable'} onClick={() => { setNote(null); setExcluded(new Set()); setSource({ kind: 'copy', index: b.index }); }}>
                  Preview
                </button>
                <button type="button" className="np-link" disabled={busy || b.status === 'unreadable'} onClick={() => void saveCopy(b.index)}>
                  Save a copy…
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <p className="import-note" role="status">
          {note}
        </p>
      )}
      <p className="import-note">Only the five most recent copies are kept. Use “Save a copy…” to keep one permanently.</p>
      <div className="import-actions set-actions">
        <button type="button" className="import-btn is-quiet" onClick={() => onClose(false, null)}>
          Back to library
        </button>
      </div>
    </div>
  );
}
