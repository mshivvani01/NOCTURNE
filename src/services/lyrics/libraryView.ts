import type { TimingMode } from '../../types/lyrics';
import { buildFromLrc, buildFromPlainText } from '../timeline/lyricsToTimeline';
import type { LibraryEntry } from './lyricsLibrary';
import { trackKeyOf } from './trackMatcher';

/** Pure view-model for the Lyrics Library screen (2.0.0). No storage, no React. */
export type FormatFilter = 'all' | 'lrc' | 'txt';
export type TimingFilter = 'all' | TimingMode | 'invalid';

export interface EntryView {
  entry: LibraryEntry;
  /** Timing quality derived by re-parsing the stored text. 'invalid' when it no longer parses. */
  timing: TimingMode | 'invalid';
  wordCount: number;
  /** Format label shown to the user. */
  formatLabel: string;
}

export const TIMING_LABEL: Record<TimingMode | 'invalid', string> = {
  'word-exact': 'Word-exact (supplied timestamps)',
  'line-estimated': 'Line-synced, word timing estimated',
  mixed: 'Mixed (some words exact, some estimated)',
  unsynchronized: 'Not synchronised (progressive reading)',
  invalid: 'Invalid - could not be parsed',
};

/** Derives timing quality from the stored text. Never throws; unparsable entries are reported as 'invalid'. */
export function describeEntry(entry: LibraryEntry): EntryView {
  let timing: TimingMode | 'invalid' = 'invalid';
  let wordCount = 0;
  try {
    const built = entry.kind === 'lrc' ? buildFromLrc(entry.text) : buildFromPlainText(entry.text);
    if (built.ok) {
      timing = entry.kind === 'lrc' ? built.timingMode : 'unsynchronized';
      wordCount = built.words.length;
    }
  } catch {
    /* stays invalid */
  }
  return { entry, timing, wordCount, formatLabel: entry.kind === 'lrc' ? (timing === 'word-exact' ? 'Enhanced LRC' : 'LRC') : 'Text' };
}

export interface LibraryQuery {
  text?: string;
  format?: FormatFilter;
  timing?: TimingFilter;
}

/** Newest first; filters combine with AND. Text matches title, artist and album (case-insensitive). */
export function queryLibrary(entries: readonly LibraryEntry[], q: LibraryQuery): EntryView[] {
  const text = (q.text ?? '').trim().toLowerCase();
  const out: EntryView[] = [];
  for (const entry of entries) {
    if (q.format && q.format !== 'all' && entry.kind !== q.format) continue;
    if (text) {
      const hay = [entry.meta.title, entry.meta.artist, entry.meta.album].filter(Boolean).join('\n').toLowerCase();
      if (!hay.includes(text)) continue;
    }
    const view = describeEntry(entry);
    if (q.timing && q.timing !== 'all' && view.timing !== q.timing) continue;
    out.push(view);
  }
  return out.sort((a, b) => b.entry.addedAt - a.entry.addedAt);
}

export interface LibraryOverview {
  totalEntries: number;
  /** Distinct songs (by lower-cased title + artist). */
  totalTracks: number;
  invalidEntries: number;
  recent: LibraryEntry[];
}

export function overviewOf(entries: readonly LibraryEntry[], recentCount = 3): LibraryOverview {
  const tracks = new Set(entries.map((e) => `${(e.meta.title ?? '').trim().toLowerCase()}|${(e.meta.artist ?? '').trim().toLowerCase()}`));
  const invalidEntries = entries.filter((e) => describeEntry(e).timing === 'invalid').length;
  const recent = [...entries].sort((a, b) => b.addedAt - a.addedAt).slice(0, recentCount);
  return { totalEntries: entries.length, totalTracks: tracks.size, invalidEntries, recent };
}

/** Groups of entries that share identical lyrics text (same kind) - candidates for duplicate resolution. */
export function duplicateGroups(entries: readonly LibraryEntry[]): LibraryEntry[][] {
  const norm = (t: string): string => t.replace(/\r\n/g, '\n').trim();
  const map = new Map<string, LibraryEntry[]>();
  for (const e of entries) {
    const k = `${e.kind}\u0000${norm(e.text)}`;
    map.set(k, [...(map.get(k) ?? []), e]);
  }
  return [...map.values()].filter((g) => g.length > 1);
}

/** Groups of entries that are the same song (same normalised title/artist/album) but may hold different lyrics. */
export function sameSongGroups(entries: readonly LibraryEntry[]): LibraryEntry[][] {
  const map = new Map<string, LibraryEntry[]>();
  for (const e of entries) {
    const k = trackKeyOf(e.meta);
    if (!k) continue;
    map.set(k, [...(map.get(k) ?? []), e]);
  }
  return [...map.values()].filter((g) => g.length > 1);
}

/** All duplicate candidates (identical lyrics OR same song), merged so an entry appears in one group only. */
export function duplicateCandidates(entries: readonly LibraryEntry[]): LibraryEntry[][] {
  const groups = [...duplicateGroups(entries), ...sameSongGroups(entries)];
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    let r = x;
    while ((parent.get(r) ?? r) !== r) r = parent.get(r) ?? r;
    return r;
  };
  for (const g of groups) for (const e of g) if (!parent.has(e.id)) parent.set(e.id, e.id);
  for (const g of groups) for (let i = 1; i < g.length; i++) parent.set(find(g[i].id), find(g[0].id));
  const byRoot = new Map<string, LibraryEntry[]>();
  for (const e of entries) {
    if (!parent.has(e.id)) continue;
    const r = find(e.id);
    byRoot.set(r, [...(byRoot.get(r) ?? []), e]);
  }
  return [...byRoot.values()].filter((g) => g.length > 1);
}

export interface EntryComparison {
  sameText: boolean;
  lines: [number, number];
  words: [number, number];
  timing: [TimingMode | 'invalid', TimingMode | 'invalid'];
  /** 1-based number of the first line that differs, or null when the texts are identical. */
  firstDifferingLine: number | null;
}

/** Side-by-side facts for choosing which duplicate to keep. Pure. */
export function compareEntries(a: LibraryEntry, b: LibraryEntry): EntryComparison {
  const lines = (t: string): string[] => t.replace(/\r\n?/g, '\n').trim().split('\n');
  const la = lines(a.text);
  const lb = lines(b.text);
  let first: number | null = null;
  for (let i = 0; i < Math.max(la.length, lb.length); i++) {
    if ((la[i] ?? '') !== (lb[i] ?? '')) {
      first = i + 1;
      break;
    }
  }
  const da = describeEntry(a);
  const db = describeEntry(b);
  return { sameText: first === null && a.kind === b.kind, lines: [la.length, lb.length], words: [da.wordCount, db.wordCount], timing: [da.timing, db.timing], firstDifferingLine: first };
}
