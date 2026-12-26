/**
 * Validation for exporting the redacted diagnostics report (2.0.1). The renderer sends only the report text; the main
 * process owns the save dialog and the path. Defence in depth: the text must carry the redacted-report header, contain
 * no control characters, and must not contain a file-system path (2.0.2: drive paths with either slash, UNC shares,
 * file:// URLs and user-profile folders are all refused; 2.0.1 only caught `C:\`).
 */
export const DIAGNOSTICS_HEADER = 'NOCTURNE diagnostics (redacted)';
export const MAX_DIAGNOSTICS_CHARS = 100_000;

export function parseDiagnosticsSaveRequest(args: readonly unknown[]): string | null {
  if (args.length !== 1 || typeof args[0] !== 'string') return null;
  const text = args[0];
  if (text.length === 0 || text.length > MAX_DIAGNOSTICS_CHARS) return null;
  if (!text.startsWith(DIAGNOSTICS_HEADER)) return null;
  if (containsPathLikeText(text)) return null;
  if (hasForbiddenControlChars(text)) return null;
  return text;
}

/** Newline and tab are allowed; every other control character (including NUL and DEL) is refused. */
export function hasForbiddenControlChars(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if ((c < 0x20 && c !== 0x0a && c !== 0x09 && c !== 0x0d) || c === 0x7f) return true;
  }
  return false;
}

/** True when the text looks like it carries a local path. A single letter + colon + slash only counts when not part of a longer word (so `http://` is not a drive). */
export function containsPathLikeText(text: string): boolean {
  return (
    /(?<![A-Za-z0-9])[A-Za-z]:[\\/]/.test(text) || // C:\ or C:/
    /\\\\[^\s\\]+\\/.test(text) || // \\server\share
    /file:\/\//i.test(text) ||
    /(?:^|[\s"'(=])\/(?:Users|home)\/[^\s/]+/.test(text) || // /Users/name, /home/name
    /%[A-Za-z_]+%/.test(text) // %APPDATA% style references
  );
}

export type DiagnosticsSaveResponse = { ok: true } | { ok: false; error: string } | { canceled: true };

export function parseDiagnosticsSaveResponse(value: unknown): DiagnosticsSaveResponse | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.canceled === true) return { canceled: true };
  if (v.ok === true) return { ok: true };
  if (v.ok === false) return { ok: false, error: typeof v.error === 'string' && v.error ? v.error.slice(0, 300) : 'The report could not be saved.' };
  return null;
}
