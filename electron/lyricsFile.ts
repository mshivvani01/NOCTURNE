/**
 * Pure validation of a user-chosen lyrics file. The renderer never supplies a path: the main process shows the
 * native open dialog, reads the chosen file itself and passes the bytes through this validator.
 * Imported text is treated strictly as data (it is never executed, evaluated or rendered as HTML).
 */
export const MAX_LYRICS_BYTES = 256 * 1024;
export const ALLOWED_LYRICS_EXTENSIONS = ['.lrc', '.txt'] as const;
export type LyricsFileKind = 'lrc' | 'txt';

export type LyricsFileResult =
  | { ok: true; fileName: string; kind: LyricsFileKind; text: string }
  | { ok: false; error: string };
/** Everything the import IPC may resolve with. */
export type LyricsImportResponse = LyricsFileResult | { canceled: true };

export const MAX_ERROR_CHARS = 300;
/** More than this many stripped characters AND more than this share of the text => not lyrics text. */
const MAX_CONTROL_SHARE = 0.02;
const MIN_CONTROL_COUNT = 16;
/**
 * Removed from imported text: C0 controls except TAB/LF/CR, DEL, C1 controls, zero-width space, LRM/RLM, bidi
 * embedding/override/isolate controls and the BOM. ZWJ/ZWNJ (U+200C/U+200D) are kept on purpose: they are required
 * to spell Tamil/Indic/Persian text and emoji sequences correctly.
 */
// eslint-disable-next-line no-control-regex
const STRIP_CONTROLS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

/** Normalises line endings (CRLF/CR/NEL/LS/PS -> LF) and strips control characters. Returns the count removed. */
export function sanitizeLyricsText(input: string): { text: string; removed: number } {
  const unified = input.replace(/\r\n?|[\u0085\u2028\u2029]/g, '\n');
  let removed = 0;
  const text = unified.replace(STRIP_CONTROLS, () => {
    removed++;
    return '';
  });
  return { text, removed };
}

export function lyricsKindFromName(name: string): LyricsFileKind | null {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  const ext = m ? `.${m[1].toLowerCase()}` : '';
  return ext === '.lrc' ? 'lrc' : ext === '.txt' ? 'txt' : null;
}

/** Last path segment only (handles both separators); the full path is never returned to the renderer. */
export function safeBaseName(p: string): string {
  const base = p.split(/[\\/]/).pop() ?? '';
  // eslint-disable-next-line no-control-regex
  return base.replace(/[\u0000-\u001f]/g, '').slice(0, 120);
}

export function validateLyricsFile(fileName: string, bytes: Uint8Array): LyricsFileResult {
  const name = safeBaseName(fileName);
  const kind = lyricsKindFromName(name);
  if (!kind) return { ok: false, error: 'Only .lrc and .txt files can be imported.' };
  if (bytes.byteLength === 0) return { ok: false, error: 'The file is empty.' };
  if (bytes.byteLength > MAX_LYRICS_BYTES) {
    return { ok: false, error: `The file is too large (limit ${Math.round(MAX_LYRICS_BYTES / 1024)} KB).` };
  }
  if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) {
    return { ok: false, error: 'The file is UTF-16 encoded. Please save it as UTF-8 and try again.' };
  }
  for (let i = 0; i < bytes.length; i++) {
    if (bytes[i] === 0) return { ok: false, error: 'This does not look like a text file (binary content detected).' };
  }
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, error: 'The file is not valid UTF-8 text. Please save it as UTF-8 and try again.' };
  }
  const cleaned = sanitizeLyricsText(text);
  if (cleaned.removed > MIN_CONTROL_COUNT && cleaned.removed > text.length * MAX_CONTROL_SHARE) {
    return { ok: false, error: 'This does not look like a text file (too many control characters).' };
  }
  text = cleaned.text;
  if (!text.trim()) return { ok: false, error: 'The file contains no text.' };
  return { ok: true, fileName: name, kind, text };
}

/**
 * Strict shape check for what crosses the IPC boundary (used by the renderer; the preload carries an equivalent
 * inline copy because sandboxed preloads cannot import local modules). Unknown fields are dropped, strings are
 * bounded, `kind` must agree with the file extension. Returns null when the value is not a valid response.
 */
export function parseLyricsImportResponse(value: unknown): LyricsImportResponse | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.canceled === true) return { canceled: true };
  if (v.ok === false) {
    return { ok: false, error: typeof v.error === 'string' && v.error ? v.error.slice(0, MAX_ERROR_CHARS) : 'The file could not be imported.' };
  }
  if (v.ok !== true) return null;
  if (typeof v.fileName !== 'string' || typeof v.text !== 'string' || (v.kind !== 'lrc' && v.kind !== 'txt')) return null;
  if (v.fileName.length === 0 || v.fileName.length > 120 || /[\\/]/.test(v.fileName)) return null; // a base name only, never a path
  if (lyricsKindFromName(v.fileName) !== v.kind) return null;
  if (v.text.length === 0 || v.text.length > MAX_LYRICS_BYTES) return null;
  return { ok: true, fileName: v.fileName, kind: v.kind, text: v.text };
}
