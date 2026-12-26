/**
 * Splits a lyric line into display words. Punctuation stays attached to its word (never dropped).
 * Whitespace-delimited scripts are split on whitespace; runs of CJK / Thai (no spaces) use Intl.Segmenter when available.
 */
const NEEDS_SEGMENTER = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u0e00-\u0e7f]/u;
const MAX_TOKEN = 48;

type SegmenterCtor = new (locale?: string, options?: { granularity: 'word' }) => {
  segment(input: string): Iterable<{ segment: string; isWordLike?: boolean }>;
};

function segmentRun(token: string): string[] {
  const Ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
  if (!Ctor) return [token];
  const out: string[] = [];
  let leading = '';
  for (const part of new Ctor(undefined, { granularity: 'word' }).segment(token)) {
    if (part.isWordLike) {
      out.push(leading + part.segment);
      leading = '';
    } else if (out.length > 0) {
      out[out.length - 1] += part.segment; // trailing punctuation sticks to the previous word
    } else {
      leading += part.segment;
    }
  }
  if (leading) out.push(leading);
  return out.length ? out : [token];
}

function chunk(token: string): string[] {
  const chars = Array.from(token);
  if (chars.length <= MAX_TOKEN) return [token];
  const parts: string[] = [];
  for (let i = 0; i < chars.length; i += MAX_TOKEN) parts.push(chars.slice(i, i + MAX_TOKEN).join(''));
  return parts;
}

export function segmentLine(line: string): string[] {
  const out: string[] = [];
  for (const token of line.split(/\s+/)) {
    if (!token) continue;
    const pieces = NEEDS_SEGMENTER.test(token) ? segmentRun(token) : [token];
    for (const p of pieces) out.push(...chunk(p));
  }
  return out;
}

/** Relative duration weight of a word: its letters/digits count, with a floor so "I" and "—" still take time. */
export function wordWeight(word: string): number {
  const letters = Array.from(word).filter((c) => /[\p{L}\p{N}]/u.test(c)).length;
  return Math.max(2, letters);
}
