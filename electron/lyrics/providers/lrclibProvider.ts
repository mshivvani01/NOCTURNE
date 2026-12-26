import type { RemoteCandidate } from '../lyricsProtocol';
import { RemoteProviderError } from '../remoteProvider';
import type { RemoteLyricsProvider, RemoteLyricsText, SafeQuery } from '../remoteProvider';
import { MAX_LYRICS_TEXT } from '../lyricsProtocol';
import { getJson, RequestGate } from './http';
import type { FetchLike } from './http';
import { APP_USER_AGENT_PRODUCT, readLrclibConfig } from './providerConfig';
import type { DormantReason, ProviderEnv } from './providerConfig';

/**
 * LRCLIB adapter (https://lrclib.net/docs).
 * LRCLIB is an openly accessible, free lyrics API requiring no API key and allowing anonymous desktop client access
 * when identified with a descriptive User-Agent header.
 *
 * V4.0.0 upgrades:
 *  - Enabled by default (can be disabled via NOCTURNE_LRCLIB_ENABLED=0 or user Settings).
 *  - Uses GET /api/get (signature match with duration) first, falling back to GET /api/search + normalized search.
 *  - Supports instrumental track detection (`instrumental: true`).
 *  - Supports Enhanced LRC word-level timings from `lyricsfile` when `hasWordSync: true`.
 *  - Caches loaded records in-memory by ID to avoid duplicate HTTP roundtrips between search() and load().
 */
const HOST = 'lrclib.net';
const BASE = `https://${HOST}/api`;
const ID = /^\d{1,12}$/;
const MAX_MEM_RECORDS = 32;

export interface AdapterDeps {
  fetchImpl?: FetchLike;
  now?: () => number;
  sleep?: (ms: number, signal: AbortSignal) => Promise<void>;
}

interface StoredRecord {
  kind: 'lrc' | 'txt';
  text: string;
}

const obj = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const str = (v: unknown, max = 300): string | undefined => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

/** Strip bracketed/dash remaster/feat suffixes for a fallback search when exact metadata returns 0 hits. */
function simplifyTitle(title: string): string {
  return title
    .replace(/[([{][^)\]}]*\b(remaster(ed)?|feat|ft|featuring|with|deluxe|bonus|explicit|clean|radio|mono|stereo|version|edit)\b[^)\]}]*[)\]}]/gi, ' ')
    .replace(/\s[-–—]\s.*\b(remaster(ed)?|deluxe|bonus|radio|mono|stereo|explicit|clean|version|edit)\b.*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function primaryArtist(artist: string): string {
  return artist.split(/[,;&]|\b(?:feat\.?|ft\.?|featuring|with)\b/i)[0]?.trim() || artist;
}

function formatLrcTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped - mins * 60;
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(2).padStart(5, '0')}`;
}

/**
 * Extracts Enhanced LRC from LRCLIB's `lyricsfile` YAML when `hasWordSync` is true.
 * Falls back to null if the YAML does not contain valid word-level timings.
 */
export function extractWordSyncedLrc(lyricsfile: unknown): string | null {
  if (typeof lyricsfile !== 'string' || lyricsfile.length > MAX_LYRICS_TEXT) return null;
  if (!lyricsfile.includes('words:')) return null;
  const lines: string[] = [];
  const rawLines = lyricsfile.split(/\r?\n/);
  let currentLineStart: number | null = null;
  let currentWords: Array<{ text: string; start: number }> = [];
  let inWords = false;
  let pendingWordText: string | null = null;

  const flushLine = (): void => {
    if (currentWords.length > 0) {
      const start = currentLineStart ?? currentWords[0].start;
      const lineTag = `[${formatLrcTime(start)}]`;
      const body = currentWords.map((w) => `<${formatLrcTime(w.start)}>${w.text}`).join(' ');
      lines.push(`${lineTag}${body}`);
    }
    currentLineStart = null;
    currentWords = [];
    inWords = false;
    pendingWordText = null;
  };

  for (const raw of rawLines) {
    const lineStartMatch = /^\s*-\s*start:\s*([0-9]+(?:\.[0-9]+)?)/.exec(raw);
    if (lineStartMatch) {
      flushLine();
      currentLineStart = Number(lineStartMatch[1]);
      continue;
    }
    if (/^\s*words:\s*$/.test(raw)) {
      inWords = true;
      continue;
    }
    if (inWords) {
      const wordTextMatch = /^\s*-\s*text:\s*(.+)$/.exec(raw);
      if (wordTextMatch) {
        pendingWordText = wordTextMatch[1].replace(/^['"]|['"]$/g, '').trim();
        continue;
      }
      const wordStartMatch = /^\s*start:\s*([0-9]+(?:\.[0-9]+)?)/.exec(raw);
      if (wordStartMatch && pendingWordText !== null) {
        const start = Number(wordStartMatch[1]);
        if (Number.isFinite(start) && pendingWordText) {
          currentWords.push({ text: pendingWordText, start });
        }
        pendingWordText = null;
        continue;
      }
      if (/^\s*[a-zA-Z_]+:/.test(raw) && !/^\s*(?:text|start|end):/.test(raw)) {
        inWords = false;
      }
    }
  }
  flushLine();
  return lines.length > 0 ? lines.join('\n') : null;
}

function extractRecordText(e: Record<string, unknown>): StoredRecord | null {
  if (e.hasWordSync === true) {
    const enhanced = extractWordSyncedLrc(e.lyricsfile);
    if (enhanced && enhanced.length <= MAX_LYRICS_TEXT) return { kind: 'lrc', text: enhanced };
  }
  const synced = typeof e.syncedLyrics === 'string' ? e.syncedLyrics : '';
  if (synced.trim() && synced.length <= MAX_LYRICS_TEXT) return { kind: 'lrc', text: synced };
  const plain = typeof e.plainLyrics === 'string' ? e.plainLyrics : '';
  if (plain.trim() && plain.length <= MAX_LYRICS_TEXT) return { kind: 'txt', text: plain };
  return null;
}

export function createLrclibProvider(env: ProviderEnv, deps: AdapterDeps = {}): RemoteLyricsProvider & { dormantReason(): DormantReason | null } {
  const cfg = readLrclibConfig(env);
  const gate = new RequestGate(450, 2500, deps.now, deps.sleep); // polite: >= 450ms spacing per LRCLIB docs (200-500ms)
  const userAgent = cfg.userAgent ?? `${APP_USER_AGENT_PRODUCT} (https://github.com/pixel-and-co/nocturne; desktop lyrics visualizer)`;
  const http = (signal: AbortSignal) => ({ allowedHost: HOST, signal, userAgent, fetchImpl: deps.fetchImpl, retryOn503: true });
  const memRecords = new Map<string, StoredRecord>();

  const rememberRecord = (id: string, rec: StoredRecord | null): void => {
    if (!rec) return;
    memRecords.set(id, rec);
    if (memRecords.size > MAX_MEM_RECORDS) {
      const oldest = memRecords.keys().next().value;
      if (oldest !== undefined) memRecords.delete(oldest);
    }
  };

  const toCandidate = (e: Record<string, unknown>): RemoteCandidate | null => {
    const id = typeof e.id === 'number' && Number.isSafeInteger(e.id) && e.id > 0 ? String(e.id) : undefined;
    const title = str(e.trackName) ?? str(e.name);
    if (!id || !title) return null;
    const instrumental = e.instrumental === true;
    const rec = instrumental ? null : extractRecordText(e);
    if (!instrumental && !rec) return null;
    if (rec) rememberRecord(id, rec);
    const c: RemoteCandidate = {
      providerId: 'lrclib',
      id,
      title,
      synced: rec?.kind === 'lrc',
      ...(instrumental ? { instrumental: true } : {}),
    };
    const artist = str(e.artistName);
    const album = str(e.albumName);
    if (artist) c.artist = artist;
    if (album) c.album = album;
    if (typeof e.duration === 'number' && Number.isFinite(e.duration) && e.duration > 0 && e.duration < 86400) {
      c.durationMs = Math.round(e.duration * 1000);
    }
    return c;
  };

  const dormant = (): DormantReason | null => (cfg.enabled ? null : 'disabled');

  return {
    id: 'lrclib',
    displayName: 'LRCLIB',
    authorization: 'authorized',
    dataTransmitted: 'track title, artist, album, duration (and your IP address) sent to lrclib.net',
    attribution: 'Lyrics from LRCLIB',
    synced: true,
    wordTimestamps: true,
    priority: 20,
    cachePolicy: { metadataTtlMs: 30 * 60_000, textTtlMs: 7 * 24 * 60 * 60_000, persist: true },
    dormantReason: dormant,
    isConfigured: () => dormant() === null,
    async search(q: SafeQuery, signal: AbortSignal): Promise<RemoteCandidate[]> {
      if (dormant()) throw new RemoteProviderError('unauthorized');
      // 1. Try exact signature endpoint /api/get when artist + duration are available (1..3600 s).
      const durationSec = q.durationMs ? Math.round(q.durationMs / 1000) : 0;
      if (q.artist && durationSec >= 1 && durationSec <= 3600) {
        const gp = new URLSearchParams({
          track_name: q.title,
          artist_name: q.artist,
          duration: String(durationSec),
        });
        if (q.album) gp.set('album_name', q.album);
        await gate.acquire(signal);
        const exact = obj(await getJson(`${BASE}/get?${gp.toString()}`, http(signal)));
        if (exact) {
          const cand = toCandidate(exact);
          if (cand) return [cand];
        }
      }

      // 2. Search endpoint /api/search
      const runSearch = async (title: string, artist?: string, album?: string): Promise<RemoteCandidate[]> => {
        const p = new URLSearchParams({ track_name: title });
        if (artist) p.set('artist_name', artist);
        if (album) p.set('album_name', album);
        await gate.acquire(signal);
        const body = await getJson(`${BASE}/search?${p.toString()}`, http(signal));
        if (body === null) return [];
        if (!Array.isArray(body)) throw new RemoteProviderError('error');
        const out: RemoteCandidate[] = [];
        for (const raw of body.slice(0, 20)) {
          const e = obj(raw);
          if (!e) continue;
          const cand = toCandidate(e);
          if (cand) out.push(cand);
        }
        return out;
      };

      let results = await runSearch(q.title, q.artist, q.album);
      if (results.length === 0) {
        const simpTitle = simplifyTitle(q.title);
        const simpArtist = q.artist ? primaryArtist(q.artist) : undefined;
        if (simpTitle && (simpTitle !== q.title || simpArtist !== q.artist || q.album)) {
          results = await runSearch(simpTitle, simpArtist);
        }
      }
      return results;
    },
    async load(id: string, signal: AbortSignal): Promise<RemoteLyricsText | null> {
      if (dormant()) throw new RemoteProviderError('unauthorized');
      if (!ID.test(id)) throw new RemoteProviderError('error');
      const cached = memRecords.get(id);
      if (cached) return { kind: cached.kind, text: cached.text, attribution: this.attribution };
      await gate.acquire(signal);
      const body = obj(await getJson(`${BASE}/get/${id}`, http(signal)));
      if (!body || body.instrumental === true) return null;
      const rec = extractRecordText(body);
      if (!rec) return null;
      rememberRecord(id, rec);
      return { kind: rec.kind, text: rec.text, attribution: this.attribution };
    },
  };
}
