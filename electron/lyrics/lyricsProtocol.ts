/**
 * Pure (Electron-free) wire protocol for online lyrics lookup. Used by the main process to validate what the renderer
 * sends and to shape what it gets back, and by the renderer to re-validate replies. Nothing here does I/O.
 *
 * Data minimisation: a lookup carries ONLY title, artist, album and duration of the current track. No account, device,
 * file path, position, history or app information is part of the protocol.
 */
export const MAX_FIELD = 300;
export const MAX_ID = 200;
export const MAX_LYRICS_TEXT = 256 * 1024;
export const MAX_CANDIDATES = 20;
const MAX_DURATION_MS = 24 * 3600 * 1000;
const REQUEST_ID = /^[A-Za-z0-9_-]{1,64}$/;
const PROVIDER_ID = /^[a-z0-9][a-z0-9-]{0,39}$/;

export interface LyricsSearchRequest {
  requestId: string;
  title: string;
  artist?: string;
  album?: string;
  durationMs?: number;
  /** Provider ids the user switched off: they must not receive the query. */
  disabled?: string[];
}
export interface LyricsLoadRequest {
  requestId: string;
  providerId: string;
  id: string;
}
export interface LyricsCancelRequest {
  requestId: string;
}

export type LyricsFailureCode = 'unavailable' | 'timeout' | 'rate-limited' | 'unauthorized' | 'error';

export interface RemoteCandidate {
  providerId: string;
  id: string;
  title: string;
  artist?: string;
  album?: string;
  durationMs?: number;
  /** Provider says this entry has timestamps. */
  synced: boolean;
  /** Provider explicitly marks the track as instrumental (no lyrics). */
  instrumental?: boolean;
}

export type LyricsSearchResponse =
  | { status: 'results'; candidates: RemoteCandidate[] }
  | { status: 'none' }
  | { status: 'no-provider' } // nothing configured: not an error, the renderer skips online lookup
  | { status: LyricsFailureCode; retryAfterMs?: number };

export type LyricsLoadResponse =
  | { status: 'lyrics'; providerId: string; id: string; kind: 'lrc' | 'txt'; text: string; attribution?: string; copyright?: string; backlinkUrl?: string }
  | { status: 'none' }
  | { status: LyricsFailureCode; retryAfterMs?: number };

export type ProviderState = 'ready' | 'disabled' | 'permission-required' | 'credentials-required' | 'obligations-pending' | 'not-configured';
const STATES: readonly string[] = ['ready', 'disabled', 'permission-required', 'credentials-required', 'obligations-pending', 'not-configured'];

/** 3.3.0: what the service has observed about a provider since start. Never persisted, never carries content or secrets. */
export interface ProviderHealth {
  status: 'idle' | 'healthy' | 'degraded' | 'cooling-down';
  lastOkAt?: number;
  lastFailureAt?: number;
  lastFailureCode?: LyricsFailureCode;
  consecutiveFailures: number;
  cooldownUntil?: number;
}
export const IDLE_HEALTH: ProviderHealth = { status: 'idle', consecutiveFailures: 0 };
const HEALTH_STATUSES: readonly string[] = ['idle', 'healthy', 'degraded', 'cooling-down'];
const FAILURE_CODES: readonly string[] = ['unavailable', 'timeout', 'rate-limited', 'unauthorized', 'error'];

export interface RemoteProviderStatus {
  id: string;
  /** Why the provider is (not) usable. Never carries credentials. */
  state: ProviderState;
  displayName: string;
  authorization: 'licensed' | 'authorized';
  configured: boolean;
  dataTransmitted: string;
  attribution?: string;
  synced: boolean;
  wordTimestamps: boolean;
  priority: number;
  cachePolicy: { metadataTtlMs: number; textTtlMs: number; persist: boolean };
  /** 3.3.0 */
  health: ProviderHealth;
  /** 3.3.0: obligations this build still lacks (non-empty => dormant regardless of configuration). */
  obligationsPending: string[];
}

/** A provider-supplied link is kept only if it is a plain https URL (no credentials/port). It is displayed, never followed. */
export function cleanBacklink(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 300) return undefined;
  try {
    const u = new URL(value.trim());
    if (u.protocol !== 'https:' || u.username || u.password || u.port || !u.hostname.includes('.')) return undefined;
    return u.toString();
  } catch {
    return undefined;
  }
}

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g;
// eslint-disable-next-line no-control-regex
const HAS_CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/; // non-global: .test() keeps no state

export function cleanText(value: unknown, max = MAX_FIELD): string | undefined {
  if (typeof value !== 'string') return undefined;
  const t = value.replace(CONTROL, ' ').replace(/\s+/g, ' ').trim();
  return t ? t.slice(0, max) : undefined;
}

function plainObject(v: unknown): Record<string, unknown> | null {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return null;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null ? (v as Record<string, unknown>) : null;
}

function onlyKeys(o: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(o).every((k) => allowed.includes(k));
}

/** IPC args must be exactly one plain object with only the listed keys. */
function single(args: readonly unknown[], allowed: readonly string[]): Record<string, unknown> | null {
  if (args.length !== 1) return null;
  const o = plainObject(args[0]);
  return o && onlyKeys(o, allowed) ? o : null;
}

export function parseSearchRequest(args: readonly unknown[]): LyricsSearchRequest | null {
  const o = single(args, ['requestId', 'title', 'artist', 'album', 'durationMs', 'disabled']);
  if (!o) return null;
  if (typeof o.requestId !== 'string' || !REQUEST_ID.test(o.requestId)) return null;
  const title = cleanText(o.title);
  if (!title) return null;
  if (o.artist !== undefined && typeof o.artist !== 'string') return null;
  if (o.album !== undefined && typeof o.album !== 'string') return null;
  const out: LyricsSearchRequest = { requestId: o.requestId, title };
  const artist = cleanText(o.artist);
  const album = cleanText(o.album);
  if (artist) out.artist = artist;
  if (album) out.album = album;
  if (o.disabled !== undefined) {
    if (!Array.isArray(o.disabled) || o.disabled.length > 10 || !o.disabled.every((x) => typeof x === 'string' && PROVIDER_ID.test(x))) return null;
    out.disabled = [...(o.disabled as string[])];
  }
  if (o.durationMs !== undefined) {
    if (typeof o.durationMs !== 'number' || !Number.isFinite(o.durationMs) || o.durationMs < 0 || o.durationMs > MAX_DURATION_MS) return null;
    out.durationMs = Math.round(o.durationMs);
  }
  return out;
}

export function parseLoadRequest(args: readonly unknown[]): LyricsLoadRequest | null {
  const o = single(args, ['requestId', 'providerId', 'id']);
  if (!o) return null;
  if (typeof o.requestId !== 'string' || !REQUEST_ID.test(o.requestId)) return null;
  if (typeof o.providerId !== 'string' || !PROVIDER_ID.test(o.providerId)) return null;
  if (typeof o.id !== 'string' || o.id.length === 0 || o.id.length > MAX_ID || HAS_CONTROL.test(o.id)) return null;
  return { requestId: o.requestId, providerId: o.providerId, id: o.id };
}

export function parseCancelRequest(args: readonly unknown[]): LyricsCancelRequest | null {
  const o = single(args, ['requestId']);
  return o && typeof o.requestId === 'string' && REQUEST_ID.test(o.requestId) ? { requestId: o.requestId } : null;
}

const FAILURES: readonly string[] = ['unavailable', 'timeout', 'rate-limited', 'unauthorized', 'error'];

function failureOf(o: Record<string, unknown>): { status: LyricsFailureCode; retryAfterMs?: number } | null {
  if (typeof o.status !== 'string' || !FAILURES.includes(o.status)) return null;
  const f: { status: LyricsFailureCode; retryAfterMs?: number } = { status: o.status as LyricsFailureCode };
  if (typeof o.retryAfterMs === 'number' && Number.isFinite(o.retryAfterMs) && o.retryAfterMs >= 0) f.retryAfterMs = Math.min(Math.round(o.retryAfterMs), 3600_000);
  return f;
}

/** Rebuilds a search reply field by field; anything malformed collapses to a generic error (never trusted as-is). */
export function sanitizeSearchResponse(value: unknown): LyricsSearchResponse {
  const o = plainObject(value);
  if (!o) return { status: 'error' };
  if (o.status === 'none' || o.status === 'no-provider') return { status: o.status };
  if (o.status === 'results') {
    if (!Array.isArray(o.candidates)) return { status: 'error' };
    const candidates: RemoteCandidate[] = [];
    for (const raw of o.candidates.slice(0, MAX_CANDIDATES)) {
      const c = plainObject(raw);
      if (!c) continue;
      const title = cleanText(c.title);
      const id = typeof c.id === 'string' && c.id.length > 0 && c.id.length <= MAX_ID ? c.id : undefined;
      if (!title || !id || typeof c.providerId !== 'string' || !PROVIDER_ID.test(c.providerId)) continue;
      const cand: RemoteCandidate = { providerId: c.providerId, id, title, synced: c.synced === true, ...(c.instrumental === true ? { instrumental: true } : {}) };
      const artist = cleanText(c.artist);
      const album = cleanText(c.album);
      if (artist) cand.artist = artist;
      if (album) cand.album = album;
      if (typeof c.durationMs === 'number' && Number.isFinite(c.durationMs) && c.durationMs > 0 && c.durationMs <= MAX_DURATION_MS) cand.durationMs = Math.round(c.durationMs);
      candidates.push(cand);
    }
    return candidates.length ? { status: 'results', candidates } : { status: 'none' };
  }
  return failureOf(o) ?? { status: 'error' };
}

export function sanitizeLoadResponse(value: unknown): LyricsLoadResponse {
  const o = plainObject(value);
  if (!o) return { status: 'error' };
  if (o.status === 'none') return { status: 'none' };
  if (o.status === 'lyrics') {
    if (typeof o.providerId !== 'string' || !PROVIDER_ID.test(o.providerId) || typeof o.id !== 'string' || o.id.length > MAX_ID) return { status: 'error' };
    if (o.kind !== 'lrc' && o.kind !== 'txt') return { status: 'error' };
    if (typeof o.text !== 'string' || o.text.length === 0 || o.text.length > MAX_LYRICS_TEXT) return { status: 'error' };
    const out: LyricsLoadResponse = { status: 'lyrics', providerId: o.providerId, id: o.id, kind: o.kind, text: o.text };
    const attribution = cleanText(o.attribution, 200);
    if (attribution) out.attribution = attribution;
    const copyright = cleanText(o.copyright, 300);
    if (copyright) out.copyright = copyright;
    const backlinkUrl = cleanBacklink(o.backlinkUrl);
    if (backlinkUrl) out.backlinkUrl = backlinkUrl;
    return out;
  }
  return failureOf(o) ?? { status: 'error' };
}

export function sanitizeProviders(value: unknown): RemoteProviderStatus[] {
  if (!Array.isArray(value)) return [];
  const out: RemoteProviderStatus[] = [];
  for (const raw of value.slice(0, 10)) {
    const p = plainObject(raw);
    if (!p || typeof p.id !== 'string' || !PROVIDER_ID.test(p.id)) continue;
    const name = cleanText(p.displayName, 80);
    const cp = plainObject(p.cachePolicy);
    if (!name || (p.authorization !== 'licensed' && p.authorization !== 'authorized')) continue;
    const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(v, 30 * 24 * 3600_000) : 0);
    const h = plainObject(p.health);
    const ts = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);
    const health: ProviderHealth = {
      status: h && typeof h.status === 'string' && HEALTH_STATUSES.includes(h.status) ? (h.status as ProviderHealth['status']) : 'idle',
      consecutiveFailures: Math.min(Math.floor(num(h?.consecutiveFailures)), 1000),
    };
    const lastOkAt = ts(h?.lastOkAt);
    const lastFailureAt = ts(h?.lastFailureAt);
    const cooldownUntil = ts(h?.cooldownUntil);
    if (lastOkAt) health.lastOkAt = lastOkAt;
    if (lastFailureAt) health.lastFailureAt = lastFailureAt;
    if (cooldownUntil) health.cooldownUntil = cooldownUntil;
    if (typeof h?.lastFailureCode === 'string' && FAILURE_CODES.includes(h.lastFailureCode)) health.lastFailureCode = h.lastFailureCode as LyricsFailureCode;
    const pending = Array.isArray(p.obligationsPending) ? p.obligationsPending.slice(0, 10).map((x) => cleanText(x, 200)).filter((x): x is string => Boolean(x)) : [];
    out.push({
      health,
      obligationsPending: pending,
      id: p.id,
      displayName: name,
      authorization: p.authorization,
      configured: p.configured === true,
      state: typeof p.state === 'string' && STATES.includes(p.state) ? (p.state as ProviderState) : p.configured === true ? 'ready' : 'not-configured',
      dataTransmitted: cleanText(p.dataTransmitted, 400) ?? '',
      attribution: cleanText(p.attribution, 200),
      synced: p.synced === true,
      wordTimestamps: p.wordTimestamps === true,
      priority: num(p.priority),
      cachePolicy: { metadataTtlMs: num(cp?.metadataTtlMs), textTtlMs: num(cp?.textTtlMs), persist: cp?.persist === true && num(cp?.textTtlMs) > 0 },
    });
  }
  return out;
}
