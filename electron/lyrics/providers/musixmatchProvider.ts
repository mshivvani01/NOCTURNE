import type { RemoteCandidate } from '../lyricsProtocol';
import { cleanBacklink, MAX_LYRICS_TEXT } from '../lyricsProtocol';
import { RemoteProviderError } from '../remoteProvider';
import type { RemoteLyricsProvider, RemoteLyricsText, SafeQuery } from '../remoteProvider';
import { getJson, RequestGate } from './http';
import { APP_USER_AGENT_PRODUCT, dormantReason, readConfig } from './providerConfig';
import type { DormantReason, ProviderEnv } from './providerConfig';
import type { AdapterDeps } from './lrclibProvider';

/**
 * Musixmatch adapter - DORMANT BY DEFAULT. Needs a Musixmatch API key AND a commercial/licensed plan covering full and
 * synced lyrics (the free tier is a non-commercial ~30% preview). Enabled only with NOCTURNE_MUSIXMATCH_ENABLED=1,
 * NOCTURNE_MUSIXMATCH_API_KEY and NOCTURNE_MUSIXMATCH_AUTH_REF (reference to the agreement).
 * Written from Musixmatch's public method names (track.search, track.subtitle.get, track.lyrics.get); NOT exercised
 * against the live API, and word-level "richsync" is intentionally not implemented. The key lives only in this module.
 */
const HOST = 'api.musixmatch.com';
const BASE = `https://${HOST}/ws/1.1`;
const ID = /^\d{1,12}$/;
const PREVIEW_MARKER = /\*{5,}|not for commercial use/i; // free-tier truncated body: never shown as full lyrics

const obj = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const str = (v: unknown, max = 300): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

/** Musixmatch wraps every reply in message.header.status_code (the HTTP status is not authoritative). */
function unwrap(body: unknown): Record<string, unknown> | null {
  const msg = obj(obj(body)?.message);
  const code = obj(msg?.header)?.status_code;
  if (typeof code !== 'number') throw new RemoteProviderError('error');
  if (code === 200) return obj(msg?.body) ?? {};
  if (code === 404) return null;
  if (code === 401 || code === 403) throw new RemoteProviderError('unauthorized');
  if (code === 402 || code === 429) throw new RemoteProviderError('rate-limited');
  throw new RemoteProviderError(code >= 500 ? 'unavailable' : 'error');
}

/** `restricted: 1` = the API withholds this content for the caller's country/plan. Treated as "no lyrics", never displayed. */
const restricted = (o: Record<string, unknown> | null | undefined): boolean => o?.restricted === 1 || o?.restricted === true || o?.restricted === '1';

/**
 * 3.3.0: obligations of the Musixmatch API terms (as summarised in docs/PROVIDER-AUTHORIZATION-3.3.0.md) that this build
 * does NOT implement. providers/index.ts keeps the adapter dormant while this list is non-empty, whatever the config says.
 */
export const MUSIXMATCH_PENDING_OBLIGATIONS: readonly string[] = [
  'Musixmatch lyrics tracking script (needs a CSP and security review before any third-party script can load in the renderer)',
  '"Lyrics powered by" image linked to the returned backlink (needs an approved external-link and image path)',
  'Written confirmation from Musixmatch that the agreement covers this distribution',
];

export function createMusixmatchProvider(env: ProviderEnv, deps: AdapterDeps = {}): RemoteLyricsProvider & { dormantReason(): DormantReason | null } {
  const cfg = readConfig(env, 'MUSIXMATCH');
  const gate = new RequestGate(500, 2000, deps.now, deps.sleep);
  const userAgent = APP_USER_AGENT_PRODUCT;
  const call = async (method: string, params: Record<string, string>, signal: AbortSignal): Promise<Record<string, unknown> | null> => {
    if (dormantReason(cfg, true) || !cfg.apiKey) throw new RemoteProviderError('unauthorized');
    const p = new URLSearchParams({ ...params, apikey: cfg.apiKey, format: 'json' });
    await gate.acquire(signal);
    return unwrap(await getJson(`${BASE}/${method}?${p.toString()}`, { allowedHost: HOST, signal, userAgent, fetchImpl: deps.fetchImpl }));
  };
  return {
    id: 'musixmatch',
    displayName: 'Musixmatch',
    authorization: 'licensed',
    dataTransmitted: 'track title, artist, album (and your IP address) sent to api.musixmatch.com',
    attribution: 'Lyrics powered by Musixmatch',
    synced: true,
    wordTimestamps: false,
    priority: 10,
    cachePolicy: { metadataTtlMs: 10 * 60_000, textTtlMs: 0, persist: false }, // caching is a separate plan right: off until the agreement states it
    dormantReason: () => dormantReason(cfg, true),
    isConfigured: () => dormantReason(cfg, true) === null,
    async search(q: SafeQuery, signal: AbortSignal): Promise<RemoteCandidate[]> {
      const params: Record<string, string> = { q_track: q.title, f_has_lyrics: '1', page_size: '10', s_track_rating: 'desc' };
      if (q.artist) params.q_artist = q.artist;
      const body = await call('track.search', params, signal);
      const list = body?.track_list;
      if (!list) return [];
      if (!Array.isArray(list)) throw new RemoteProviderError('error');
      const out: RemoteCandidate[] = [];
      for (const raw of list.slice(0, 10)) {
        const t = obj(obj(raw)?.track);
        const id = typeof t?.track_id === 'number' && Number.isSafeInteger(t.track_id) && t.track_id > 0 ? String(t.track_id) : undefined;
        const title = str(t?.track_name);
        if (!t || !id || !title) continue;
        const c: RemoteCandidate = { providerId: 'musixmatch', id, title, synced: t.has_subtitles === 1 };
        const artist = str(t.artist_name);
        const album = str(t.album_name);
        if (artist) c.artist = artist;
        if (album) c.album = album;
        if (typeof t.track_length === 'number' && t.track_length > 0 && t.track_length < 86400) c.durationMs = Math.round(t.track_length * 1000);
        out.push(c);
      }
      return out;
    },
    async load(id: string, signal: AbortSignal): Promise<RemoteLyricsText | null> {
      if (!ID.test(id)) throw new RemoteProviderError('error');
      const sub = obj((await call('track.subtitle.get', { track_id: id, subtitle_format: 'lrc' }, signal))?.subtitle);
      const lrc = typeof sub?.subtitle_body === 'string' ? sub.subtitle_body : '';
      if (!restricted(sub) && lrc.trim() && lrc.length <= MAX_LYRICS_TEXT && !PREVIEW_MARKER.test(lrc)) return { kind: 'lrc', text: lrc, copyright: str(sub?.lyrics_copyright, 300), backlinkUrl: cleanBacklink(sub?.backlink_url) };
      const lyr = obj((await call('track.lyrics.get', { track_id: id }, signal))?.lyrics);
      if (restricted(lyr)) return null; // 3.3.0: the API marks lyrics withheld for this territory/plan: never shown
      const txt = typeof lyr?.lyrics_body === 'string' ? lyr.lyrics_body : '';
      if (!txt.trim() || txt.length > MAX_LYRICS_TEXT || PREVIEW_MARKER.test(txt)) return null; // preview-only text is refused
      return { kind: 'txt', text: txt, attribution: this.attribution, copyright: str(lyr?.lyrics_copyright, 300), backlinkUrl: cleanBacklink(lyr?.backlink_url) };
    },
  };
}
