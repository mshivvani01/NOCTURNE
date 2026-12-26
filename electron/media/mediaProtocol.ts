/**
 * Pure (Electron-free) wire format between the Windows media helper, the main process and the renderer.
 * Everything that crosses a boundary is sanitised here: unknown fields are dropped, strings are length-capped
 * and stripped of control characters, numbers must be finite and in range.
 */
export type PlaybackStatusWire = 'playing' | 'paused' | 'stopped' | 'closed' | 'changing' | 'unknown';
export type ProviderHealth = 'available' | 'unavailable';
export type UnavailableReason = 'unsupported-platform' | 'helper-start-failed' | 'helper-failed' | 'helper-error';

export interface MediaWireState {
  provider: ProviderHealth;
  reason?: UnavailableReason;
  /** True when Windows reports a current media session. */
  session: boolean;
  app?: string;
  title?: string;
  artist?: string;
  album?: string;
  status?: PlaybackStatusWire;
  positionMs?: number | null;
  durationMs?: number | null;
}

export const MAX_TEXT = 300;
const MAX_MS = 24 * 3600 * 1000;
const STATUSES: readonly PlaybackStatusWire[] = ['playing', 'paused', 'stopped', 'closed', 'changing', 'unknown'];
const REASONS: readonly UnavailableReason[] = ['unsupported-platform', 'helper-start-failed', 'helper-failed', 'helper-error'];

export function cleanText(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  // eslint-disable-next-line no-control-regex
  const t = value.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, MAX_TEXT) : undefined;
}

function cleanMs(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= MAX_MS ? Math.round(value) : null;
}

/** Returns a sanitised state or null when the payload is not a media state at all. Never throws. */
export function sanitizeMediaState(raw: unknown): MediaWireState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.provider !== 'available' && r.provider !== 'unavailable') return null;
  const out: MediaWireState = { provider: r.provider, session: r.session === true };
  if (r.provider === 'unavailable') {
    out.reason = REASONS.includes(r.reason as UnavailableReason) ? (r.reason as UnavailableReason) : 'helper-error';
    out.session = false;
    return out;
  }
  if (!out.session) return out;
  const app = cleanText(r.app);
  const title = cleanText(r.title);
  const artist = cleanText(r.artist);
  const album = cleanText(r.album);
  if (app) out.app = app;
  if (title) out.title = title;
  if (artist) out.artist = artist;
  if (album) out.album = album;
  out.status = STATUSES.includes(r.status as PlaybackStatusWire) ? (r.status as PlaybackStatusWire) : 'unknown';
  out.positionMs = cleanMs(r.positionMs);
  out.durationMs = cleanMs(r.durationMs);
  return out;
}

/**
 * NOCTURNE follows Spotify only. Windows can expose several SMTC sessions at once (a browser tab, a video player,
 * Spotify...). Following whichever one Windows calls "current" would show unrelated media, so sessions whose app id
 * does not match are ignored. Spotify's AppUserModelId is `Spotify.exe` (desktop installer) or
 * `SpotifyAB.SpotifyMusic_<hash>!Spotify` (Microsoft Store build).
 */
export const SPOTIFY_APP_PATTERN = /(^|[\\!._-])spotify(\.exe)?([!._-]|$)|spotifyab/i;
export const MAX_SESSIONS = 8;

export function isSpotifyApp(app: string | undefined): boolean {
  return typeof app === 'string' && SPOTIFY_APP_PATTERN.test(app);
}

const STATUS_RANK: Record<PlaybackStatusWire, number> = { playing: 5, changing: 4, paused: 3, unknown: 2, stopped: 1, closed: 0 };

/**
 * Chooses the session to follow from every SMTC session the helper reported. Pure.
 *  - Non-Spotify sessions are never selected.
 *  - Among several Spotify sessions: playing beats paused beats the rest; then the one Windows marks as current;
 *    then the first reported.
 *  - A Spotify session whose status is `closed` is stale (the app is going away) and is treated as "no session".
 * Returns the chosen session as a wire state, or `{ session: false }` when there is nothing appropriate.
 */
export function selectSession(sessions: MediaWireState[], currentApp?: string): MediaWireState {
  const candidates = sessions.filter((s) => s.session && isSpotifyApp(s.app) && s.status !== 'closed');
  if (candidates.length === 0) return { provider: 'available', session: false };
  let best = candidates[0];
  let bestRank = STATUS_RANK[best.status ?? 'unknown'] * 2 + (currentApp && best.app === currentApp ? 1 : 0);
  for (const c of candidates.slice(1)) {
    const rank = STATUS_RANK[c.status ?? 'unknown'] * 2 + (currentApp && c.app === currentApp ? 1 : 0);
    if (rank > bestRank) {
      best = c;
      bestRank = rank;
    }
  }
  return best;
}

/**
 * Parses one stdout line from the helper. Returns null for blank / malformed / oversized lines.
 * Snapshot formats: v1 `{type:'snapshot', session:false}` (nothing playing), `{type:'snapshot', sessions:[...]}` (1.9.1+,
 * every session; the selection happens here, in testable TypeScript), or the 1.6-1.9.0 single-session form.
 */
export function parseHelperLine(line: string): MediaWireState | null {
  const trimmed = line.trim();
  if (!trimmed || trimmed.length > 16384 || trimmed[0] !== '{') return null;
  try {
    const obj = JSON.parse(trimmed) as Record<string, unknown>;
    if (obj.v !== 1) return null;
    if (obj.type === 'error') return { provider: 'unavailable', reason: 'helper-error', session: false };
    if (obj.type !== 'snapshot') return null;
    if (Array.isArray(obj.sessions)) {
      const wires: MediaWireState[] = [];
      for (const raw of obj.sessions.slice(0, MAX_SESSIONS)) {
        if (typeof raw !== 'object' || raw === null) continue;
        const w = sanitizeMediaState({ ...(raw as Record<string, unknown>), provider: 'available', session: true });
        if (w) wires.push(w);
      }
      return selectSession(wires, cleanText(obj.currentApp));
    }
    const single = sanitizeMediaState({ ...obj, provider: 'available' });
    if (!single) return null;
    return single.session ? selectSession([single]) : single;
  } catch {
    return null;
  }
}

/** Equality used to avoid re-sending identical states over IPC (position is compared at 1 s resolution). */
export function sameMediaState(a: MediaWireState | null, b: MediaWireState | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.provider === b.provider &&
    a.reason === b.reason &&
    a.session === b.session &&
    a.app === b.app &&
    a.title === b.title &&
    a.artist === b.artist &&
    a.album === b.album &&
    a.status === b.status &&
    a.durationMs === b.durationMs &&
    Math.floor((a.positionMs ?? -1000) / 1000) === Math.floor((b.positionMs ?? -1000) / 1000)
  );
}
