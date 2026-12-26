import type { LyricsDocument, LyricWord, TimelineBuild, TimingMode } from '../../types/lyrics';
import { parseLrc } from '../lyrics/lrcParser';
import type { LrcLine } from '../lyrics/lrcParser';
import { parsePlainText } from '../lyrics/plainText';
import { segmentLine, wordWeight } from './wordSegmentation';

/** Max words per scene (one on-screen constellation). Scenes also break on long instrumental gaps. */
export const SCENE_TARGET_WORDS = 24;
export const SCENE_MAX_WORDS = 40;
export const SCENE_GAP_S = 6;
/** A line never claims more than this much time per word, so a long instrumental gap does not stretch words out. */
const MAX_S_PER_WORD = 0.9;
const MIN_LINE_SPAN_S = 0.8;
/** Share of the available interval used by the words; the rest is a breathing gap before the next line. */
const USABLE = 0.92;
const DEFAULT_LAST_LINE_S = 4;
const MIN_SPACING_S = 0.12;
export const DEFAULT_PACE_WPM = 90;
export const MIN_PACE_WPM = 20;
export const MAX_PACE_WPM = 300;

const round3 = (n: number): number => Math.round(n * 1000) / 1000;

interface Placed {
  line: LrcLine;
  start: number;
  end: number;
}

/**
 * Deterministic interval assignment. Lines sharing a timestamp split that interval evenly in file order
 * (so duplicate timestamps never collapse onto one instant). The last line ends at [length:] if known.
 */
function placeLines(lines: LrcLine[], lengthS: number | undefined): Placed[] {
  const placed: Placed[] = [];
  let i = 0;
  while (i < lines.length) {
    let j = i;
    while (j < lines.length && lines[j].timeS === lines[i].timeS) j++;
    const start = lines[i].timeS;
    let end = j < lines.length ? lines[j].timeS : lengthS !== undefined && lengthS > start ? lengthS : start + DEFAULT_LAST_LINE_S;
    const k = j - i;
    if (end <= start) end = start + DEFAULT_LAST_LINE_S;
    for (let n = 0; n < k; n++) {
      placed.push({ line: lines[i + n], start: start + ((end - start) * n) / k, end: start + ((end - start) * (n + 1)) / k });
    }
    i = j;
  }
  return placed;
}

/** Splits `scenes` greedily on line boundaries; breaks on long gaps and at SCENE_MAX_WORDS. */
export function computeGroups(words: LyricWord[], lineStarts: number[]): number[] {
  if (words.length === 0) return [];
  const groups = [0];
  let sceneWords = 0;
  for (let li = 0; li < lineStarts.length; li++) {
    const start = lineStarts[li];
    const end = li + 1 < lineStarts.length ? lineStarts[li + 1] : words.length;
    const count = end - start;
    if (count <= 0) continue;
    const gap = start > 0 ? words[start].time - words[start - 1].time : 0;
    const wouldOverflow = sceneWords + count > SCENE_MAX_WORDS;
    if (start > 0 && sceneWords > 0 && (wouldOverflow || sceneWords >= SCENE_TARGET_WORDS || gap > SCENE_GAP_S)) {
      groups.push(start);
      sceneWords = 0;
    }
    sceneWords += count;
  }
  return groups;
}

/**
 * LRC -> word timeline.
 *  - Lines with enhanced <mm:ss.xx> tags use the supplied word times ("word-exact").
 *  - Other lines are ESTIMATED: words are spread across the line's interval in proportion to their length.
 *    This is interpolation, not karaoke-grade alignment, and the returned timingMode says so.
 */
export function buildFromLrc(text: string, durationMs?: number): TimelineBuild & { ok: boolean; errors: string[]; meta: ReturnType<typeof parseLrc>['meta'] } {
  const parsed = parseLrc(text);
  const empty = { words: [], groups: [], lineStarts: [], timingMode: 'line-estimated' as TimingMode, warnings: parsed.warnings, ok: false, errors: parsed.errors, meta: parsed.meta };
  if (!parsed.ok) return empty;
  const lengthS = parsed.meta.lengthS ?? (durationMs ? durationMs / 1000 : undefined);
  const placed = placeLines(parsed.lines, lengthS);
  const words: LyricWord[] = [];
  const lineStarts: number[] = [];
  let exact = 0;
  let estimated = 0;
  let lastTime = -1;
  const push = (w: string, t: number): void => {
    const time = round3(Math.max(t, lastTime >= 0 ? lastTime + MIN_SPACING_S * 0.25 : 0)); // monotonic, never equal
    lastTime = time;
    words.push({ text: w, time });
  };

  for (const { line, start, end } of placed) {
    if (!line.text) continue; // empty line = instrumental break; it only bounds the previous interval
    if (line.words && line.words.length > 0) {
      lineStarts.push(words.length);
      for (const w of line.words) push(w.text, w.timeS);
      exact++;
      continue;
    }
    const tokens = segmentLine(line.text);
    if (tokens.length === 0) continue;
    lineStarts.push(words.length);
    const span = Math.min(end - start, Math.max(MIN_LINE_SPAN_S, tokens.length * MAX_S_PER_WORD)) * USABLE;
    const weights = tokens.map(wordWeight);
    const total = weights.reduce((a, b) => a + b, 0);
    let acc = 0;
    tokens.forEach((tok, i) => {
      push(tok, start + (span * acc) / total);
      acc += weights[i];
    });
    estimated++;
  }

  if (words.length === 0) return { ...empty, errors: ['The lyrics contain no words.'] };
  const timingMode: TimingMode = exact > 0 && estimated === 0 ? 'word-exact' : exact > 0 ? 'mixed' : 'line-estimated';
  return { words, groups: computeGroups(words, lineStarts), lineStarts, timingMode, warnings: parsed.warnings, ok: true, errors: [], meta: parsed.meta };
}

export interface PlainOptions {
  paceWpm?: number;
  /** If provided, words are spread evenly over this many seconds instead of using the pace. */
  spreadOverS?: number;
}

/**
 * Plain text -> UNSYNCHRONIZED word timeline. Times are a presentation pace only (words per minute or an even
 * spread); they carry no information about when words are sung and the result is labelled 'unsynchronized'.
 */
export function buildFromPlainText(text: string, opts: PlainOptions = {}): TimelineBuild & { ok: boolean; errors: string[] } {
  const parsed = parsePlainText(text);
  const base = { words: [] as LyricWord[], groups: [] as number[], lineStarts: [] as number[], timingMode: 'unsynchronized' as TimingMode, warnings: parsed.warnings };
  if (!parsed.ok) return { ...base, ok: false, errors: parsed.errors };
  const lines = parsed.lines.map((l) => (l ? segmentLine(l) : []));
  const count = lines.reduce((n, l) => n + l.length, 0);
  if (count === 0) return { ...base, ok: false, errors: ['The text contains no words.'] };
  const wpm = Math.min(MAX_PACE_WPM, Math.max(MIN_PACE_WPM, Number.isFinite(opts.paceWpm) ? (opts.paceWpm as number) : DEFAULT_PACE_WPM));
  const perWord = opts.spreadOverS && opts.spreadOverS > 0 ? opts.spreadOverS / count : 60 / wpm;
  const words: LyricWord[] = [];
  const lineStarts: number[] = [];
  let t = 0;
  let pendingBreak = false;
  for (const tokens of lines) {
    if (tokens.length === 0) {
      pendingBreak = words.length > 0;
      continue;
    }
    if (pendingBreak) t += perWord * 1.5; // stanza break: a short pause
    pendingBreak = false;
    lineStarts.push(words.length);
    for (const tok of tokens) {
      words.push({ text: tok, time: round3(t) });
      t += perWord;
    }
  }
  return { ...base, words, groups: computeGroups(words, lineStarts), lineStarts, ok: true, errors: [] };
}

export type BuildResult = TimelineBuild & { ok: boolean; errors: string[] };

export function buildTimeline(doc: LyricsDocument, extra: { durationMs?: number } = {}): BuildResult {
  if (doc.kind === 'lrc') return buildFromLrc(doc.text, doc.meta.durationMs ?? extra.durationMs);
  return buildFromPlainText(doc.text, { paceWpm: doc.paceWpm });
}
