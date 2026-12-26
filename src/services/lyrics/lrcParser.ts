/**
 * Defensive LRC parser. Never throws. Supports:
 *  - [mm:ss.xx] / [mm:ss.xxx] / [mm:ss:xx] / [mm:ss] / [h:mm:ss.xx] line timestamps, several per line;
 *  - metadata tags [ti:] [ar:] [al:] [length:] [offset:];
 *  - "enhanced" per-word tags <mm:ss.xx> (real word-level timing);
 *  - BOM, CRLF, Unicode text, empty (instrumental) lines.
 * Malformed input produces warnings/errors, not exceptions.
 */
export const MAX_LRC_LINES = 4000;
export const MAX_LINE_CHARS = 500;

export interface LrcWord {
  text: string;
  timeS: number;
}
export interface LrcLine {
  timeS: number;
  text: string;
  /** Present only when the line carried enhanced per-word timestamps. */
  words?: LrcWord[];
}
export interface LrcMeta {
  title?: string;
  artist?: string;
  album?: string;
  lengthS?: number;
  offsetMs: number;
}
export interface LrcParseResult {
  ok: boolean;
  lines: LrcLine[];
  meta: LrcMeta;
  warnings: string[];
  errors: string[];
}

// Groups: 1 = first number, 2 = second, 3 = optional third (colon form), 4 = optional dot fraction. See toSeconds().
const TS = /^\[(\d{1,3}):(\d{1,2})(?::(\d{1,3}))?(?:\.(\d{1,3}))?\]/;
const META = /^\[([a-zA-Z#]+):([^\]]*)\]\s*$/;
const WORD_TAG = /<(\d{1,3}):(\d{1,2})(?::(\d{1,3}))?(?:\.(\d{1,3}))?>/g;

/**
 * Converts the captured parts of a timestamp to seconds, or null when the value is not a valid time.
 *   a:b            -> mm:ss
 *   a:b.f          -> mm:ss.f
 *   a:b:c          -> mm:ss:xx (colon-separated hundredths, the documented older LRC form). 3.0.0: this used to be read as
 *                     h:mm:ss, so [01:23:45] became 5025 s instead of 83.45 s. No song lyric is an hour or more in
 *                     practice, so the colon form is never read as hours.
 *   a:b:c.f        -> h:mm:ss.f (unambiguous: a dot fraction after three parts can only mean hours).
 */
function toSeconds(a: string, b: string, c: string | undefined, dot: string | undefined): number | null {
  const frac = (v: string | undefined): number => (v ? Number(`0.${v}`) : 0);
  if (c === undefined) {
    const min = Number(a);
    const sec = Number(b);
    if (sec >= 60) return null;
    return min * 60 + sec + frac(dot);
  }
  if (dot === undefined) {
    const min = Number(a);
    const sec = Number(b);
    if (sec >= 60) return null;
    return min * 60 + sec + frac(c);
  }
  const h = Number(a);
  const min = Number(b);
  const sec = Number(c);
  if (a.length > 2 || c.length > 2 || min >= 60 || sec >= 60) return null;
  return h * 3600 + min * 60 + sec + frac(dot);
}

function parseLength(v: string): number | undefined {
  const m = /^(\d{1,3}):(\d{1,2})(?:\.\d+)?$/.exec(v.trim());
  if (!m || Number(m[2]) >= 60) return undefined;
  return Number(m[1]) * 60 + Number(m[2]);
}

function cleanLineText(t: string): string {
  // 3.0.0: also strips C1 controls, zero-width space, LRM/RLM, bidi embedding/override/isolate controls and the BOM, so a
  // library entry restored from a backup cannot carry display-spoofing characters into the constellation.
  // eslint-disable-next-line no-control-regex
  return t.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim();
}

function parseEnhanced(text: string, lineStartS: number): { plain: string; words: LrcWord[] } | null {
  WORD_TAG.lastIndex = 0;
  if (!WORD_TAG.test(text)) return null;
  WORD_TAG.lastIndex = 0;
  const words: LrcWord[] = [];
  let lastIndex = 0;
  // Text before the first <tag> belongs to the line and begins at the line's own timestamp (it must not vanish).
  let pendingTime: number | null = lineStartS;
  let m: RegExpExecArray | null;
  const flush = (chunk: string): void => {
    if (pendingTime === null) return;
    for (const w of chunk.split(/\s+/).filter(Boolean)) words.push({ text: w, timeS: pendingTime });
  };
  while ((m = WORD_TAG.exec(text)) !== null) {
    flush(text.slice(lastIndex, m.index));
    pendingTime = toSeconds(m[1], m[2], m[3], m[4]) ?? pendingTime;
    lastIndex = m.index + m[0].length;
  }
  flush(text.slice(lastIndex));
  if (words.length === 0) return null;
  return { plain: cleanLineText(words.map((w) => w.text).join(' ')), words };
}

export function parseLrc(input: string): LrcParseResult {
  const result: LrcParseResult = { ok: false, lines: [], meta: { offsetMs: 0 }, warnings: [], errors: [] };
  if (typeof input !== 'string' || !input.trim()) {
    result.errors.push('The lyrics file is empty.');
    return result;
  }
  const raw = input.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  let lines = raw;
  if (lines.length > MAX_LRC_LINES) {
    result.warnings.push(`Only the first ${MAX_LRC_LINES} lines are used.`);
    lines = lines.slice(0, MAX_LRC_LINES);
  }
  let untimed = 0;
  let malformed = 0;
  let truncated = 0;
  const out: LrcLine[] = [];

  lines.forEach((rawLine) => {
    let rest = rawLine.trim();
    if (!rest) return;
    const times: number[] = [];
    let badStamp = false;
    for (;;) {
      const m = TS.exec(rest);
      if (!m) break;
      const t = toSeconds(m[1], m[2], m[3], m[4]);
      if (t === null) badStamp = true;
      else times.push(t);
      rest = rest.slice(m[0].length);
    }
    if (times.length === 0) {
      const meta = META.exec(rawLine.trim());
      if (meta) {
        const key = meta[1].toLowerCase();
        const val = cleanLineText(meta[2]);
        if (key === 'ti' && val) result.meta.title = val.slice(0, 200);
        else if (key === 'ar' && val) result.meta.artist = val.slice(0, 200);
        else if (key === 'al' && val) result.meta.album = val.slice(0, 200);
        else if (key === 'length') result.meta.lengthS = parseLength(val);
        else if (key === 'offset') {
          const n = Number(val);
          if (Number.isFinite(n) && Math.abs(n) <= 60000) result.meta.offsetMs = n;
          else result.warnings.push('Ignored an invalid [offset:] tag.');
        }
        return;
      }
      if (badStamp || /^\[[^\]]*\d+:\d+[^\]]*\]/.test(rawLine.trim())) malformed++;
      else untimed++;
      return;
    }
    if (badStamp) malformed++;
    let text = rest;
    let words: LrcWord[] | undefined;
    const enhanced = parseEnhanced(text, times[0]);
    if (enhanced) {
      text = enhanced.plain;
      words = enhanced.words;
    } else {
      text = cleanLineText(text);
    }
    if (text.length > MAX_LINE_CHARS) {
      text = text.slice(0, MAX_LINE_CHARS);
      truncated++;
      words = undefined;
    }
    for (const t of times) {
      const line: LrcLine = { timeS: t, text };
      if (words && times.length === 1) line.words = words;
      else if (words) line.words = words.map((w) => ({ text: w.text, timeS: w.timeS - times[0] + t }));
      out.push(line);
    }
  });

  if (malformed) result.warnings.push(`${malformed} line(s) had a malformed timestamp and were skipped.`);
  if (untimed) result.warnings.push(`${untimed} line(s) without a timestamp were ignored.`);
  if (truncated) result.warnings.push(`${truncated} very long line(s) were shortened.`);

  // Apply [offset:] (positive offset = lyrics appear earlier, per the common LRC convention).
  const shift = result.meta.offsetMs / 1000;
  for (const l of out) {
    l.timeS = Math.max(0, l.timeS - shift);
    l.words?.forEach((w) => (w.timeS = Math.max(0, w.timeS - shift)));
  }
  // Stable sort by time (Array.prototype.sort is stable).
  out.sort((a, b) => a.timeS - b.timeS);
  result.lines = out;

  if (!out.some((l) => l.text)) {
    result.errors.push(
      untimed > 0
        ? 'No timestamped lyric lines were found. If this is plain text, save it as .txt and import it as unsynchronized lyrics.'
        : 'No usable timestamped lyric lines were found. Expected lines like [01:23.45] lyric text.',
    );
    return result;
  }
  result.ok = true;
  return result;
}
