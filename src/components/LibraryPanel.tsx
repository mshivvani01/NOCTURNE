import { useDialogFocus } from '../hooks/useDialogFocus';
import { useEscapeLayer } from '../hooks/useEscapeLayer';
import { useEffect, useMemo, useState, useRef } from 'react';
import type { LyricsServices } from '../hooks/useMusicSession';
import { compareEntries, describeEntry, duplicateCandidates, overviewOf, queryLibrary, TIMING_LABEL } from '../services/lyrics/libraryView';
import type { FormatFilter, TimingFilter } from '../services/lyrics/libraryView';
import type { LibraryEntry } from '../services/lyrics/lyricsLibrary';
import { LibraryRecovery } from './LibraryRecovery';
import type { RecoverySource } from './LibraryRecovery';

interface Props {
  services: LyricsServices;
  /** Opens the import flow. Importing lyrics for a song that is already saved replaces that entry. */
  onImport: () => void;
  onClose: () => void;
}

const PREVIEW_LINES = 12;
const when = (t: number): string => (Number.isFinite(t) && t > 0 ? new Date(t).toLocaleDateString() : 'unknown');

/** Lyrics Library (2.0.0): overview, search + filters, preview, delete with confirmation, JSON backup and restore. */
export function LibraryPanel({ services, onImport, onClose }: Props) {
  const dialogRef = useRef<HTMLElement>(null);
  useDialogFocus(dialogRef);
  // 2.3.0 (NOC-230-02): when the recovery view closes its own controls unmount; put focus back on a control of the Library.
  const recoverBtnRef = useRef<HTMLButtonElement>(null);
  const wasRecovering = useRef(false);
  const { library } = services;
  // A fresh snapshot array after every mutation: the library edits entry objects in place (metadata edits), so the memos
  // below depend on this array's identity rather than on the library's own (stable) array.
  const [entries, setEntries] = useState<readonly LibraryEntry[]>(() => [...library.list()]);
  const rerender = (): void => setEntries([...library.list()]);
  const [text, setText] = useState('');
  const [format, setFormat] = useState<FormatFilter>('all');
  const [timing, setTiming] = useState<TimingFilter>('all');
  const [openId, setOpenId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ title: string; artist: string; album: string; seconds: string } | null>(null);
  const [resolving, setResolving] = useState<string[] | null>(null);
  const [keepId, setKeepId] = useState<string | null>(null);
  const [recovery, setRecovery] = useState<{ initial?: RecoverySource } | null>(null);
  useEffect(() => {
    if (recovery !== null) {
      wasRecovering.current = true;
      return;
    }
    if (!wasRecovering.current) return;
    wasRecovering.current = false;
    const btn = recoverBtnRef.current;
    if (btn && !btn.disabled) btn.focus({ preventScroll: true });
    else dialogRef.current?.focus({ preventScroll: true });
  }, [recovery]);

  // Escape dismisses the innermost open step first; only when none is open does it reach App.tsx and close the panel.
  // While the recovery flow is open it registers its own layer, so this one stays inactive.
  useEscapeLayer(recovery === null && (resolving !== null || confirmId !== null || editing !== null), () => {
    if (resolving !== null) setResolving(null);
    else if (confirmId !== null) setConfirmId(null);
    else if (editing !== null) setEditing(null);
    else return false;
    return true;
  });

  // Parsing every entry is the costly part, so these are recomputed only when the library or the filters change.
  const overview = useMemo(() => overviewOf(entries), [entries]);
  const duplicates = useMemo(() => duplicateCandidates(entries), [entries]);
  const rows = useMemo(() => queryLibrary(entries, { text, format, timing }), [entries, text, format, timing]);
  const opened: LibraryEntry | undefined = openId ? library.get(openId) : undefined;

  const backup = async (): Promise<void> => {
    if (!window.nocturne?.saveLibraryBackup) return setMessage('Backups are only available in the NOCTURNE desktop app.');
    setBusy(true);
    try {
      const res = (await window.nocturne.saveLibraryBackup(library.exportJson())) as { ok?: boolean; canceled?: boolean; error?: string };
      if (res.canceled) setMessage(null);
      else if (res.ok) setMessage('Backup saved. It contains the lyrics you imported yourself.');
      else setMessage(res.error ?? 'The backup could not be saved.');
    } finally {
      setBusy(false);
    }
  };

  const restore = async (): Promise<void> => {
    if (!window.nocturne?.openLibraryBackup) return setMessage('Restoring is only available in the NOCTURNE desktop app.');
    setBusy(true);
    try {
      const res = (await window.nocturne.openLibraryBackup()) as { ok?: boolean; canceled?: boolean; error?: string; text?: string };
      if (res.canceled) return setMessage(null);
      if (!res.ok || typeof res.text !== 'string') return setMessage(res.error ?? 'The file could not be read.');
      // 2.1.0: nothing is merged until the user has seen a preview and confirmed it.
      setMessage(null);
      setRecovery({ initial: { kind: 'file', text: res.text } });
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (e: LibraryEntry): void => {
    setMessage(null);
    setEditing({ title: e.meta.title ?? '', artist: e.meta.artist ?? '', album: e.meta.album ?? '', seconds: e.meta.durationMs ? String(Math.round(e.meta.durationMs / 1000)) : '' });
  };

  const saveEdit = (id: string): void => {
    if (!editing) return;
    const secs = editing.seconds.trim();
    const durationMs = secs === '' ? null : Number(secs) * 1000;
    const res = library.updateMeta(id, { title: editing.title, artist: editing.artist, album: editing.album, durationMs });
    if (!res.ok) return setMessage(res.error);
    setEditing(null);
    setMessage('Details saved. The lyrics and their timing were not changed.');
    rerender();
  };

  const confirmResolve = (group: string[]): void => {
    if (!keepId || !group.includes(keepId)) return setMessage('Choose which entry to keep.');
    const res = library.resolveDuplicates(keepId, group.filter((id) => id !== keepId));
    if (!res.ok) return setMessage(res.error);
    setResolving(null);
    setKeepId(null);
    setMessage(`Kept one entry and removed ${res.removed}. You can undo this.`);
    rerender();
  };

  const undo = (): void => {
    const res = library.undoLastChange();
    setMessage(res.ok ? 'Last change undone.' : res.error);
    if (res.ok) {
      setOpenId(null);
      setEditing(null);
      setResolving(null);
    }
    rerender();
  };

  const remove = (id: string): void => {
    const res = library.remove(id);
    if (!res.ok) setMessage(res.error);
    setConfirmId(null);
    if (openId === id) setOpenId(null);
    rerender();
  };

  return (
    <div className="import-backdrop" role="presentation">
      <section className="import-panel lib-panel" role="dialog" aria-modal="true" aria-label="Lyrics library" ref={dialogRef} tabIndex={-1}>
        <h2>Lyrics library</h2>
        {recovery && (
          <LibraryRecovery
            library={library}
            initial={recovery.initial}
            onClose={(changed, msg) => {
              setRecovery(null);
              setMessage(msg);
              if (changed) {
                setOpenId(null);
                rerender();
              }
            }}
          />
        )}
        <div hidden={recovery !== null}>
        <p className="import-note">
          {overview.totalEntries} entr{overview.totalEntries === 1 ? 'y' : 'ies'} · {overview.totalTracks} song{overview.totalTracks === 1 ? '' : 's'}
          {overview.invalidEntries > 0 && ` · ${overview.invalidEntries} could not be parsed`}
          {duplicates.length > 0 && ` · ${duplicates.length} set${duplicates.length === 1 ? '' : 's'} of identical lyrics`}
        </p>
        {library.recoveredFromCorruption && (
          <p className="import-note" role="alert">
            {library.writeProtected
              ? 'Some saved lyrics could not be read and could not be copied aside, so saving is paused to protect them. Nothing was deleted; restart NOCTURNE.'
              : 'Some saved lyrics could not be read. The original data was set aside on this computer and nothing was deleted; the readable entries are shown below. Use “Recover lyrics…” to look inside the set-aside copy.'}
          </p>
        )}
        {overview.recent.length > 0 && (
          <p className="import-note">Recently added: {overview.recent.map((e) => e.meta.title ?? 'Untitled').join(', ')}</p>
        )}

        {duplicates.length > 0 && !resolving && (
          <ul className="set-list">
            {duplicates.map((g) => (
              <li key={g.map((x) => x.id).join('+')}>
                <span>
                  Possible duplicates: {g.map((x) => x.meta.title ?? 'Untitled').join(' / ')}
                </span>
                <button
                  type="button"
                  className="np-link"
                  onClick={() => {
                    setResolving(g.map((x) => x.id));
                    setKeepId(null);
                    setMessage(null);
                  }}
                >
                  Review
                </button>
              </li>
            ))}
          </ul>
        )}
        {resolving && (
          <div className="lib-detail" role="group" aria-label="Resolve duplicates">
            <h3 className="set-h">Choose the entry to keep</h3>
            {resolving.map((id) => {
              const entry = library.get(id);
              if (!entry) return null;
              const view = describeEntry(entry);
              const others = resolving.filter((o) => o !== id).map((o) => library.get(o)).filter((x): x is LibraryEntry => !!x);
              const cmp = others[0] ? compareEntries(entry, others[0]) : null;
              return (
                <label key={id} className="import-check set-provider">
                  <input type="radio" name="keep" checked={keepId === id} onChange={() => setKeepId(id)} />
                  <span>
                    {[entry.meta.title, entry.meta.artist].filter(Boolean).join(' · ') || 'Untitled'}
                    <small className="set-small">
                      {view.formatLabel} · {TIMING_LABEL[view.timing]} · {view.wordCount} words · Source: imported by you · Added {when(entry.addedAt)}
                    </small>
                    <small className="set-small">{cmp ? (cmp.sameText ? 'Lyrics are identical to the other entry.' : `Lyrics differ from the other entry (first difference at line ${cmp.firstDifferingLine}).`) : ''}</small>
                    <pre className="lib-preview">{entry.text.split(/\r\n|\r|\n/).slice(0, 5).join('\n')}</pre>
                  </span>
                </label>
              );
            })}
            <p className="import-note">The other entries are removed and their saved song associations move to the one you keep. Nothing is deleted until you confirm, and it can be undone.</p>
            <div className="import-actions set-actions">
              <button type="button" className="import-btn" disabled={!keepId} onClick={() => confirmResolve(resolving)}>
                Keep selected, remove the rest
              </button>
              <button type="button" className="import-btn is-quiet" onClick={() => setResolving(null)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        <input className="lib-search" type="search" placeholder="Search title, artist or album" aria-label="Search the library" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="lib-filters">
          <select aria-label="Format" value={format} onChange={(e) => setFormat(e.target.value as FormatFilter)}>
            <option value="all">All formats</option>
            <option value="lrc">LRC</option>
            <option value="txt">Text</option>
          </select>
          <select aria-label="Timing quality" value={timing} onChange={(e) => setTiming(e.target.value as TimingFilter)}>
            <option value="all">Any timing</option>
            <option value="word-exact">Word-exact</option>
            <option value="line-estimated">Line-synced (estimated words)</option>
            <option value="mixed">Mixed</option>
            <option value="unsynchronized">Not synchronised</option>
            <option value="invalid">Invalid</option>
          </select>
        </div>

        {rows.length === 0 ? (
          <p className="import-note">{entries.length === 0 ? 'The library is empty. Import an .lrc or .txt file to add lyrics.' : 'No entries match.'}</p>
        ) : (
          <ul className="set-list lib-list">
            {rows.map(({ entry, timing: t, formatLabel }) => (
              <li key={entry.id}>
                <span>
                  {[entry.meta.title, entry.meta.artist].filter(Boolean).join(' · ') || 'Untitled'}
                  <small className="set-small">
                    {formatLabel} · {TIMING_LABEL[t]}
                  </small>
                </span>
                <span className="lib-actions">
                  <button type="button" className="np-link" onClick={() => setOpenId(openId === entry.id ? null : entry.id)}>
                    {openId === entry.id ? 'Hide' : 'Open'}
                  </button>
                  {confirmId === entry.id ? (
                    <>
                      <button type="button" className="np-link" onClick={() => remove(entry.id)}>
                        Confirm delete
                      </button>
                      <button type="button" className="np-link" onClick={() => setConfirmId(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="np-link" onClick={() => setConfirmId(entry.id)}>
                      Delete
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}

        {opened && (
          <div className="lib-detail">
            <h3 className="set-h">{opened.meta.title ?? 'Untitled'}</h3>
            <p className="import-note">
              Artist: {opened.meta.artist ?? 'unknown'} · Album: {opened.meta.album ?? 'not set'} · Duration:{' '}
              {opened.meta.durationMs ? `${Math.round(opened.meta.durationMs / 1000)} s` : 'not set'} · Source: imported by you · Added: {when(opened.addedAt)}
            </p>
            <pre className="lib-preview">{opened.text.split(/\r\n|\r|\n/).slice(0, PREVIEW_LINES).join('\n')}</pre>
            {editing && (
              <div className="lib-edit">
                <input className="lib-search" aria-label="Title" placeholder="Title" value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} />
                <input className="lib-search" aria-label="Artist" placeholder="Artist" value={editing.artist} onChange={(e) => setEditing({ ...editing, artist: e.target.value })} />
                <input className="lib-search" aria-label="Album" placeholder="Album" value={editing.album} onChange={(e) => setEditing({ ...editing, album: e.target.value })} />
                <input className="lib-search" aria-label="Duration in seconds" placeholder="Duration in seconds (optional)" inputMode="numeric" value={editing.seconds} onChange={(e) => setEditing({ ...editing, seconds: e.target.value })} />
                <div className="import-actions set-actions">
                  <button type="button" className="import-btn" onClick={() => saveEdit(opened.id)}>
                    Save details
                  </button>
                  <button type="button" className="import-btn is-quiet" onClick={() => setEditing(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            )}
            <div className="import-actions set-actions">
              {!editing && (
                <button type="button" className="import-btn is-quiet" onClick={() => startEdit(opened)}>
                  Edit details…
                </button>
              )}
              <button type="button" className="import-btn is-quiet" onClick={onImport}>
                Replace / re-import…
              </button>
            </div>
            <p className="import-note">To replace these lyrics, import a file with the same title, artist and album; the existing entry is updated (and Undo restores the old lyrics).</p>
          </div>
        )}

        {message && (
          <p className="import-note" role="status">
            {message}
          </p>
        )}
        <div className="import-actions set-actions">
          <button type="button" className="import-btn is-quiet" onClick={onImport}>
            Import lyrics…
          </button>
          <button type="button" className="import-btn is-quiet" disabled={busy || entries.length === 0} onClick={() => void backup()}>
            Save backup…
          </button>
          <button type="button" className="import-btn is-quiet" disabled={busy} onClick={() => void restore()}>
            Restore backup…
          </button>
          <button type="button" className="import-btn is-quiet" ref={recoverBtnRef} disabled={library.listBackups().length === 0} onClick={() => { setMessage(null); setRecovery({}); }}>
            Recover lyrics…
          </button>
          <button type="button" className="import-btn is-quiet" disabled={!library.canUndo()} onClick={undo}>
            Undo last change
          </button>
        </div>
        <p className="import-note">Backups contain only lyrics you imported yourself, stored on this computer. Lyrics from online providers are never stored here.</p>
        <div className="import-actions">
          <button type="button" className="import-btn" onClick={onClose}>
            Close
          </button>
        </div>
        </div>
      </section>
    </div>
  );
}
