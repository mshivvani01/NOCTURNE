/**
 * Pure (Electron-free) security helpers so they can be unit-tested on any platform.
 * Nothing in here touches Node or Electron APIs.
 */

export const CHANNEL_CLOSE = 'nocturne:close-request';
/** 2.0.3: renderer tells main it consumed Escape (closed a panel), so the force-quit watchdog is cancelled. No payload. */
export const CHANNEL_ESCAPE_HANDLED = 'nocturne:escape-handled';
export const CHANNEL_INFO = 'nocturne:app-info';
export const CHANNEL_WINDOW_MINIMIZE = 'nocturne:window-minimize';
export const CHANNEL_WINDOW_TOGGLE_MAXIMIZE = 'nocturne:window-toggle-maximize';
export const CHANNEL_WINDOW_STATE = 'nocturne:window-state';
/** main -> renderer push; payload is validated by the preload before it reaches the page. */
export const CHANNEL_WINDOW_STATE_CHANGED = 'nocturne:window-state-changed';

/** Music awareness (1.6). Media state is pushed main -> renderer (validated by the preload); import has no payload. */
export const CHANNEL_MEDIA_GET = 'nocturne:media-get';
export const CHANNEL_MEDIA_STATE_CHANGED = 'nocturne:media-state-changed';
export const CHANNEL_LYRICS_IMPORT = 'nocturne:lyrics-import';
/** Library backup (2.0.0). open: no payload. save: one JSON string, validated by electron/libraryBackup.ts; the main process owns the dialogs and paths. */
export const CHANNEL_LIBRARY_BACKUP_OPEN = 'nocturne:library-backup-open';
export const CHANNEL_LIBRARY_BACKUP_SAVE = 'nocturne:library-backup-save';
/** Redacted diagnostics report (2.0.1): one validated string; the main process owns the save dialog and path. */
export const CHANNEL_DIAGNOSTICS_SAVE = 'nocturne:diagnostics-save';

/**
 * Online lyrics lookup (1.7). All network access lives in the main process behind these channels.
 * providers: no payload. search / load: one strictly-validated object (see electron/lyrics/lyricsProtocol.ts). cancel: one request id.
 */
export const CHANNEL_LYRICS_PROVIDERS = 'nocturne:lyrics-providers';
export const CHANNEL_LYRICS_SEARCH = 'nocturne:lyrics-search';
export const CHANNEL_LYRICS_LOAD = 'nocturne:lyrics-load';
export const CHANNEL_LYRICS_CANCEL = 'nocturne:lyrics-cancel';

/** The only window information the renderer ever receives. */
export interface WindowState {
  maximized: boolean;
}

/** Strict shape check (own `maximized` boolean, nothing else is trusted or forwarded). */
export function isWindowState(value: unknown): value is WindowState {
  return typeof value === 'object' && value !== null && typeof (value as { maximized?: unknown }).maximized === 'boolean';
}

/** Hostnames the dev server may use. Anything else is rejected, even when NOCTURNE_DEV_URL says so. */
const DEV_HOSTS = new Set(['127.0.0.1', 'localhost']);

/**
 * Parses NOCTURNE_DEV_URL. Only plain http on a loopback host is accepted, so even an
 * unpackaged build can never be pointed at a remote origin.
 */
export function parseDevUrl(raw: string | undefined): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' || !DEV_HOSTS.has(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

/** True when `candidate` is an http(s)/ws(s) URL on exactly the dev origin (scheme + host + port). */
export function isDevOrigin(candidate: string, dev: URL): boolean {
  try {
    const u = new URL(candidate);
    const sameHttp = u.protocol === 'http:' && u.origin === dev.origin;
    const sameWs = u.protocol === 'ws:' && u.host === dev.host;
    return sameHttp || sameWs;
  } catch {
    return false;
  }
}

/**
 * True when `candidate` is the app's own entry page. In production that is exactly
 * `<app>/dist/index.html` (query/hash ignored); any other file:// URL is refused.
 */
export function isAppFileUrl(candidate: string, appIndexFileUrl: string): boolean {
  try {
    const u = new URL(candidate);
    if (u.protocol !== 'file:') return false;
    const want = new URL(appIndexFileUrl);
    return u.pathname === want.pathname;
  } catch {
    return false;
  }
}

/** Page navigations allowed inside the window: the dev origin (dev) or the packaged index.html. */
export function isTrustedPageUrl(candidate: string, dev: URL | null, appIndexFileUrl: string): boolean {
  return dev ? isDevOrigin(candidate, dev) : isAppFileUrl(candidate, appIndexFileUrl);
}

/**
 * Network/resource requests allowed from the renderer. NOCTURNE is fully offline, so in
 * production only file:, data:, blob: and devtools-free internals are allowed; no http(s)/ws(s).
 */
export function isAllowedRequestUrl(candidate: string, dev: URL | null): boolean {
  let u: URL;
  try {
    u = new URL(candidate);
  } catch {
    return false;
  }
  if (u.protocol === 'file:' || u.protocol === 'data:' || u.protocol === 'blob:') return true;
  if (dev && isDevOrigin(candidate, dev)) return true;
  return false;
}

/** Only these exact payload shapes are accepted by the main process. */
export function isEmptyPayload(args: readonly unknown[]): boolean {
  return args.length === 0;
}

export const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'none'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "media-src 'none'",
  "manifest-src 'none'",
].join('; ');
