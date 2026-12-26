/**
 * Pure validation for library backup files (2.0.0). The renderer never supplies a path: the main process shows the
 * native save/open dialog itself. Backup text is treated strictly as data.
 * EXPORT_FORMAT mirrors src/services/lyrics/lyricsLibrary.ts (a unit test keeps them in sync).
 */
export const BACKUP_FORMAT = 'nocturne-lyrics-library';
export const MAX_BACKUP_BYTES = 4 * 1024 * 1024;

export type BackupOpenResponse = { ok: true; text: string } | { ok: false; error: string } | { canceled: true };
/** Result of validating raw file bytes: a file read can fail or succeed, but it is never "canceled". */
export type BackupValidation = Exclude<BackupOpenResponse, { canceled: true }>;
export type BackupSaveResponse = { ok: true } | { ok: false; error: string } | { canceled: true };

function looksLikeBackup(text: string): boolean {
  try {
    const v: unknown = JSON.parse(text);
    return typeof v === 'object' && v !== null && (v as { format?: unknown }).format === BACKUP_FORMAT && Array.isArray((v as { entries?: unknown }).entries);
  } catch {
    return false;
  }
}

/** The save channel carries exactly one argument: the backup JSON text. Anything else is refused (null). */
export function parseBackupSaveRequest(args: readonly unknown[]): string | null {
  if (args.length !== 1 || typeof args[0] !== 'string') return null;
  const text = args[0];
  if (text.length === 0 || text.length > MAX_BACKUP_BYTES) return null;
  return looksLikeBackup(text) ? text : null;
}

export function validateBackupBytes(bytes: Uint8Array): BackupValidation {
  if (bytes.byteLength === 0) return { ok: false, error: 'The file is empty.' };
  if (bytes.byteLength > MAX_BACKUP_BYTES) return { ok: false, error: `The file is too large (limit ${Math.round(MAX_BACKUP_BYTES / 1024 / 1024)} MB).` };
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return { ok: false, error: 'The file is not valid UTF-8 text.' };
  }
  if (!looksLikeBackup(text)) return { ok: false, error: 'This is not a NOCTURNE library backup file.' };
  return { ok: true, text };
}

/** Shape check for what crosses the IPC boundary back to the renderer (the preload carries an inline equivalent). */
export function parseBackupOpenResponse(value: unknown): BackupOpenResponse | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.canceled === true) return { canceled: true };
  if (v.ok === false) return { ok: false, error: typeof v.error === 'string' && v.error ? v.error.slice(0, 300) : 'The file could not be read.' };
  if (v.ok === true && typeof v.text === 'string' && v.text.length > 0 && v.text.length <= MAX_BACKUP_BYTES) return { ok: true, text: v.text };
  return null;
}

export function parseBackupSaveResponse(value: unknown): BackupSaveResponse | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const v = value as Record<string, unknown>;
  if (v.canceled === true) return { canceled: true };
  if (v.ok === true) return { ok: true };
  if (v.ok === false) return { ok: false, error: typeof v.error === 'string' && v.error ? v.error.slice(0, 300) : 'The backup could not be saved.' };
  return null;
}
