export const MAX_PLAIN_LINES = 2000;

export interface PlainParseResult {
  ok: boolean;
  /** Lines in order; '' marks a blank line (stanza break). Leading/trailing/duplicate blanks are removed. */
  lines: string[];
  warnings: string[];
  errors: string[];
}

/** Parses plain-text lyrics. Lines that look like LRC timestamps are flagged (the user probably picked the wrong type). */
export function parsePlainText(input: string): PlainParseResult {
  const res: PlainParseResult = { ok: false, lines: [], warnings: [], errors: [] };
  if (typeof input !== 'string' || !input.trim()) {
    res.errors.push('The text is empty.');
    return res;
  }
  let raw = input.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  if (raw.length > MAX_PLAIN_LINES) {
    res.warnings.push(`Only the first ${MAX_PLAIN_LINES} lines are used.`);
    raw = raw.slice(0, MAX_PLAIN_LINES);
  }
  let stamped = 0;
  const lines: string[] = [];
  for (const r of raw) {
    // eslint-disable-next-line no-control-regex
    const t = r.replace(/[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 500);
    if (/^\[\d{1,2}:\d{2}([.:]\d{1,3})?\]/.test(t)) stamped++;
    if (!t) {
      if (lines.length > 0 && lines[lines.length - 1] !== '') lines.push('');
    } else lines.push(t);
  }
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  if (stamped > 0) res.warnings.push('This text contains [mm:ss] timestamps. Import it as a .lrc file to use them.');
  res.lines = lines;
  res.ok = lines.some(Boolean);
  if (!res.ok) res.errors.push('The text contains no lyric lines.');
  return res;
}
