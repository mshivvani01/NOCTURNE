import { contextBridge, ipcRenderer } from 'electron';

/**
 * Restricted preload bridge. The renderer gets a fixed set of narrowly-scoped calls:
 * close / minimize / maximize-toggle, window-state read + subscription, app info.
 * No Node.js API, no ipcRenderer, no arbitrary channels, no event objects are exposed.
 * (Sandboxed preload scripts cannot import local modules, so channel names and the state check are repeated
 * here and in electron/security.ts on purpose; a unit test keeps them in sync.)
 */
type WindowState = { maximized: boolean };

const MEDIA_STATUSES = ['playing', 'paused', 'stopped', 'closed', 'changing', 'unknown'];
const MEDIA_REASONS = ['unsupported-platform', 'helper-start-failed', 'helper-failed', 'helper-error'];
const MAX_TEXT = 300;
const MAX_MS = 24 * 3600 * 1000;
const MAX_LYRICS_CHARS = 256 * 1024;

function text(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  // eslint-disable-next-line no-control-regex
  const t = value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, MAX_TEXT) : undefined;
}

function ms(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_MS ? Math.round(value) : null;
}

/**
 * Rebuilds a media state field by field (this is a whitelist, not a copy): unknown properties are dropped, strings are
 * length-capped and stripped of control characters, enums and numbers are range-checked. Mirrors
 * electron/media/mediaProtocol.ts (sanitizeMediaState); a unit test keeps the two in sync.
 */
function cleanMedia(state: unknown): Record<string, unknown> | null {
  if (typeof state !== 'object' || state === null) return null;
  const s = state as Record<string, unknown>;
  if (s.provider !== 'available' && s.provider !== 'unavailable') return null;
  if (s.provider === 'unavailable') {
    return { provider: 'unavailable', reason: MEDIA_REASONS.includes(s.reason as string) ? s.reason : 'helper-error', session: false };
  }
  if (s.session !== true) return { provider: 'available', session: false };
  const out: Record<string, unknown> = { provider: 'available', session: true };
  for (const key of ['app', 'title', 'artist', 'album'] as const) {
    const t = text(s[key]);
    if (t) out[key] = t;
  }
  out.status = MEDIA_STATUSES.includes(s.status as string) ? s.status : 'unknown';
  out.positionMs = ms(s.positionMs);
  out.durationMs = ms(s.durationMs);
  return out;
}

/** Strict shape check of the lyrics-import result. Mirrors parseLyricsImportResponse in electron/lyricsFile.ts. */
function cleanImport(value: unknown): { canceled: true } | { ok: false; error: string } | { ok: true; fileName: string; kind: 'lrc' | 'txt'; text: string } {
  const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fail('The file could not be imported.');
  const v = value as Record<string, unknown>;
  if (v.canceled === true) return { canceled: true };
  if (v.ok === false) return fail(typeof v.error === 'string' && v.error ? v.error.slice(0, 300) : 'The file could not be imported.');
  if (v.ok !== true || typeof v.fileName !== 'string' || typeof v.text !== 'string' || (v.kind !== 'lrc' && v.kind !== 'txt')) {
    return fail('The file could not be imported.');
  }
  const ext = /\.([a-z0-9]+)$/i.exec(v.fileName)?.[1]?.toLowerCase();
  if (v.fileName.length === 0 || v.fileName.length > 120 || /[\\/]/.test(v.fileName) || ext !== v.kind) return fail('The file could not be imported.');
  if (v.text.length === 0 || v.text.length > MAX_LYRICS_CHARS) return fail('The file could not be imported.');
  return { ok: true, fileName: v.fileName, kind: v.kind, text: v.text };
}

// ---- Online lyrics (1.7). Mirrors electron/lyrics/lyricsProtocol.ts (a unit test keeps the shapes in sync). ----
const LYRICS_FAILURES = ['unavailable', 'timeout', 'rate-limited', 'unauthorized', 'error'];
const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;
const PROVIDER_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

function plain(v: unknown): Record<string, unknown> | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

/** Builds the search request from whitelisted fields only (a caller cannot smuggle extra properties through). */
function lyricsSearchRequest(value: unknown): Record<string, unknown> | null {
  const v = plain(value);
  if (!v || typeof v.requestId !== 'string' || !REQUEST_ID.test(v.requestId)) return null;
  const title = text(v.title);
  if (!title) return null;
  const out: Record<string, unknown> = { requestId: v.requestId, title };
  const artist = text(v.artist);
  const album = text(v.album);
  if (artist) out.artist = artist;
  if (album) out.album = album;
  const d = ms(v.durationMs);
  if (d !== null && d > 0) out.durationMs = d;
  if (Array.isArray(v.disabled)) {
    const ids = v.disabled.filter((x): x is string => typeof x === 'string' && PROVIDER_ID.test(x)).slice(0, 10);
    if (ids.length) out.disabled = ids;
  }
  return out;
}

function lyricsReply(value: unknown): Record<string, unknown> {
  const v = plain(value);
  if (!v || typeof v.status !== 'string') return { status: 'error' };
  if (v.status === 'none' || v.status === 'no-provider') return { status: v.status };
  if (LYRICS_FAILURES.includes(v.status)) {
    const out: Record<string, unknown> = { status: v.status };
    if (typeof v.retryAfterMs === 'number' && Number.isFinite(v.retryAfterMs) && v.retryAfterMs >= 0) out.retryAfterMs = Math.min(Math.round(v.retryAfterMs), 3600000);
    return out;
  }
  if (v.status === 'results' && Array.isArray(v.candidates)) {
    const candidates: Record<string, unknown>[] = [];
    for (const raw of v.candidates.slice(0, 20)) {
      const c = plain(raw);
      const title = c ? text(c.title) : undefined;
      if (!c || !title || typeof c.id !== 'string' || c.id.length === 0 || c.id.length > 200 || typeof c.providerId !== 'string' || !PROVIDER_ID.test(c.providerId)) continue;
      const cand: Record<string, unknown> = { providerId: c.providerId, id: c.id, title, synced: c.synced === true };
      const artist = text(c.artist);
      const album = text(c.album);
      const dur = ms(c.durationMs);
      if (artist) cand.artist = artist;
      if (album) cand.album = album;
      if (dur !== null && dur > 0) cand.durationMs = dur;
      candidates.push(cand);
    }
    return candidates.length ? { status: 'results', candidates } : { status: 'none' };
  }
  if (v.status === 'lyrics' && typeof v.providerId === 'string' && PROVIDER_ID.test(v.providerId) && typeof v.id === 'string' && v.id.length <= 200 && (v.kind === 'lrc' || v.kind === 'txt') && typeof v.text === 'string' && v.text.length > 0 && v.text.length <= MAX_LYRICS_CHARS) {
    const out: Record<string, unknown> = { status: 'lyrics', providerId: v.providerId, id: v.id, kind: v.kind, text: v.text };
    const attribution = text(v.attribution);
    if (attribution) out.attribution = attribution.slice(0, 200);
    return out;
  }
  return { status: 'error' };
}

/** Shape checks for library backup IPC results. Mirror parseBackupOpenResponse / parseBackupSaveResponse in electron/libraryBackup.ts. */
function cleanBackupOpen(value: unknown): { canceled: true } | { ok: false; error: string } | { ok: true; text: string } {
  const fail = (error: string): { ok: false; error: string } => ({ ok: false, error });
  const v = plain(value);
  if (!v) return fail('The file could not be read.');
  if (v.canceled === true) return { canceled: true };
  if (v.ok === false) return fail(typeof v.error === 'string' && v.error ? v.error.slice(0, 300) : 'The file could not be read.');
  if (v.ok === true && typeof v.text === 'string' && v.text.length > 0 && v.text.length <= 4 * 1024 * 1024) return { ok: true, text: v.text };
  return fail('The file could not be read.');
}

function cleanBackupSave(value: unknown): { canceled: true } | { ok: true } | { ok: false; error: string } {
  const v = plain(value);
  if (!v) return { ok: false, error: 'The backup could not be saved.' };
  if (v.canceled === true) return { canceled: true };
  if (v.ok === true) return { ok: true };
  return { ok: false, error: typeof v.error === 'string' && v.error ? v.error.slice(0, 300) : 'The backup could not be saved.' };
}

const api = Object.freeze({
  requestClose: (): void => ipcRenderer.send('nocturne:close-request'),
  notifyEscapeHandled: (): void => ipcRenderer.send('nocturne:escape-handled'),
  minimizeWindow: (): void => ipcRenderer.send('nocturne:window-minimize'),
  toggleMaximizeWindow: (): void => ipcRenderer.send('nocturne:window-toggle-maximize'),
  getWindowState: (): Promise<WindowState> => ipcRenderer.invoke('nocturne:window-state'),
  /** Subscribes to maximize/restore changes. Only a validated `{ maximized: boolean }` is forwarded. */
  onWindowState: (callback: (state: WindowState) => void): (() => void) => {
    if (typeof callback !== 'function') return () => undefined;
    const handler = (_event: unknown, state: unknown): void => {
      if (typeof state === 'object' && state !== null && typeof (state as WindowState).maximized === 'boolean') {
        callback({ maximized: (state as WindowState).maximized });
      }
    };
    ipcRenderer.on('nocturne:window-state-changed', handler);
    return () => {
      ipcRenderer.removeListener('nocturne:window-state-changed', handler);
    };
  },
  /** Latest media metadata (sanitised in the main process; re-checked here). Null until the first state arrives. */
  getMediaState: async (): Promise<unknown> => cleanMedia(await ipcRenderer.invoke('nocturne:media-get')),
  onMediaState: (callback: (state: unknown) => void): (() => void) => {
    if (typeof callback !== 'function') return () => undefined;
    const handler = (_event: unknown, state: unknown): void => {
      const clean = cleanMedia(state);
      if (clean) callback(clean);
    };
    ipcRenderer.on('nocturne:media-state-changed', handler);
    return () => {
      ipcRenderer.removeListener('nocturne:media-state-changed', handler);
    };
  },
  /** Opens the native file dialog (main process). The renderer supplies no path; the result is re-validated here and carries only name + kind + text. */
  importLyricsFile: async (): Promise<unknown> => cleanImport(await ipcRenderer.invoke('nocturne:lyrics-import')),
  /** Native open dialog for a library backup (.json). No path from the renderer; result re-validated here. */
  openLibraryBackup: async (): Promise<unknown> => cleanBackupOpen(await ipcRenderer.invoke('nocturne:library-backup-open')),
  /** Native save dialog for a library backup. The renderer supplies only the JSON text; the main process validates it again. */
  saveLibraryBackup: async (json: unknown): Promise<unknown> =>
    typeof json === 'string' && json.length > 0 && json.length <= 4 * 1024 * 1024 ? cleanBackupSave(await ipcRenderer.invoke('nocturne:library-backup-save', json)) : { ok: false, error: 'The backup data was not valid.' },
  /** Native save dialog for the redacted diagnostics report. The renderer supplies only the text; the main process validates it again. */
  saveDiagnosticsReport: async (text: unknown): Promise<unknown> =>
    typeof text === 'string' && text.length > 0 && text.length <= 100000 ? cleanBackupSave(await ipcRenderer.invoke('nocturne:diagnostics-save', text)) : { ok: false, error: 'The report was not valid.' },
  /** Online lyrics providers compiled into this build (empty in 1.7.0). Re-validated here. */
  getLyricsProviders: async (): Promise<unknown> => {
    const list: unknown = await ipcRenderer.invoke('nocturne:lyrics-providers');
    return Array.isArray(list) ? list.slice(0, 10).filter((item) => plain(item) !== null) : [];
  },
  /** Title/artist/album/duration of the current track only. The main process re-validates and performs any network call. */
  searchLyrics: async (request: unknown): Promise<unknown> => {
    const req = lyricsSearchRequest(request);
    return req ? lyricsReply(await ipcRenderer.invoke('nocturne:lyrics-search', req)) : { status: 'error' };
  },
  loadLyrics: async (request: unknown): Promise<unknown> => {
    const v = plain(request);
    if (!v || typeof v.requestId !== 'string' || !REQUEST_ID.test(v.requestId) || typeof v.providerId !== 'string' || !PROVIDER_ID.test(v.providerId) || typeof v.id !== 'string' || v.id.length === 0 || v.id.length > 200) return { status: 'error' };
    return lyricsReply(await ipcRenderer.invoke('nocturne:lyrics-load', { requestId: v.requestId, providerId: v.providerId, id: v.id }));
  },
  cancelLyrics: (requestId: unknown): void => {
    if (typeof requestId === 'string' && REQUEST_ID.test(requestId)) ipcRenderer.send('nocturne:lyrics-cancel', { requestId });
  },
  getAppInfo: (): Promise<{ version: string; isDev: boolean }> => ipcRenderer.invoke('nocturne:app-info'),
});

contextBridge.exposeInMainWorld('nocturne', api);
