import { lyricsKindFromName, MAX_LYRICS_BYTES } from '../../../electron/lyricsFile';
import type { LyricsKind, LyricsMeta, TimingMode } from '../../types/lyrics';
import { buildFromLrc, buildFromPlainText } from '../timeline/lyricsToTimeline';

export interface ImportPreview {
  ok: boolean;
  kind: LyricsKind;
  fileName: string;
  /** Detected from [ti:]/[ar:]/[al:] tags, else guessed from the file name ("Artist - Title.lrc"). The user can correct it. */
  meta: LyricsMeta;
  /** First lines for the preview panel. */
  previewLines: string[];
  wordCount: number;
  timingMode: TimingMode;
  warnings: string[];
  errors: string[];
}

export function guessFromFileName(fileName: string): LyricsMeta {
  const base = fileName.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim();
  const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(base);
  if (m) return { artist: m[1].trim().slice(0, 200), title: m[2].trim().slice(0, 200) };
  return { title: base.slice(0, 200) };
}

/** Validates and parses an imported file's text for preview. Pure; never throws. The text is only ever treated as data. */
export function buildImportPreview(fileName: string, text: unknown): ImportPreview {
  const kind: LyricsKind = lyricsKindFromName(fileName) ?? 'txt';
  const base: ImportPreview = { ok: false, kind, fileName, meta: guessFromFileName(fileName), previewLines: [], wordCount: 0, timingMode: kind === 'lrc' ? 'line-estimated' : 'unsynchronized', warnings: [], errors: [] };
  if (!lyricsKindFromName(fileName)) return { ...base, errors: ['Only .lrc and .txt files can be imported.'] };
  if (typeof text !== 'string' || !text.trim()) return { ...base, errors: ['The file contains no text.'] };
  if (text.length > MAX_LYRICS_BYTES) return { ...base, errors: ['The file is too large.'] };

  if (kind === 'lrc') {
    const built = buildFromLrc(text);
    const meta: LyricsMeta = { ...base.meta };
    if (built.meta.title) meta.title = built.meta.title;
    if (built.meta.artist) meta.artist = built.meta.artist;
    if (built.meta.album) meta.album = built.meta.album;
    if (built.meta.lengthS) meta.durationMs = Math.round(built.meta.lengthS * 1000);
    if (!built.ok) return { ...base, meta, warnings: built.warnings, errors: built.errors };
    const lines = text.split(/\r\n|\r|\n/).map((l) => l.replace(/^(\s*\[[^\]]*\])+/, '').replace(/<[^>]*>/g, '').trim()).filter(Boolean);
    return { ...base, ok: true, meta, previewLines: lines.slice(0, 8), wordCount: built.words.length, timingMode: built.timingMode, warnings: built.warnings, errors: [] };
  }
  const built = buildFromPlainText(text);
  if (!built.ok) return { ...base, warnings: built.warnings, errors: built.errors };
  const lines = text.split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
  return { ...base, ok: true, previewLines: lines.slice(0, 8), wordCount: built.words.length, timingMode: 'unsynchronized', warnings: built.warnings, errors: [] };
}
