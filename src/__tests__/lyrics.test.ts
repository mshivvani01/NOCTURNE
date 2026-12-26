import { describe, expect, it } from 'vitest';
import { parseLrc } from '../services/lyrics/lrcParser';
import { parsePlainText } from '../services/lyrics/plainText';
import { buildImportPreview } from '../services/lyrics/importPreview';
import { LyricsLibrary, LIBRARY_KEY } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage } from '../services/lyrics/lyricsLibrary';
import { MAX_LYRICS_BYTES, validateLyricsFile, safeBaseName } from '../../electron/lyricsFile';

const enc = (s: string) => new TextEncoder().encode(s);

describe('LRC parser', () => {
  it('parses valid LRC with metadata, BOM and CRLF', () => {
    const r = parseLrc('\uFEFF[ti:Night Song]\r\n[ar:Someone]\r\n[al:Album]\r\n[length:03:05]\r\n[00:01.50]Hello world\r\n[00:04.00]Second line\r\n');
    expect(r.ok).toBe(true);
    expect(r.meta).toMatchObject({ title: 'Night Song', artist: 'Someone', album: 'Album', lengthS: 185 });
    expect(r.lines.map((l) => [l.timeS, l.text])).toEqual([[1.5, 'Hello world'], [4, 'Second line']]);
  });
  it('expands multiple timestamps on one line and sorts', () => {
    const r = parseLrc('[00:30.00][00:10.00]Chorus\n[00:20.00]Verse');
    expect(r.lines.map((l) => l.timeS)).toEqual([10, 20, 30]);
    expect(r.lines.filter((l) => l.text === 'Chorus')).toHaveLength(2);
  });
  it('handles invalid and malformed input without throwing', () => {
    expect(parseLrc('').ok).toBe(false);
    expect(parseLrc('just some words\nno stamps').ok).toBe(false);
    expect(parseLrc('just some words').errors[0]).toMatch(/plain text/);
    const r = parseLrc('[99:99.99]bad\n[00:05.00]good\n[xx:yy]nope');
    expect(r.ok).toBe(true);
    expect(r.lines).toHaveLength(1);
    expect(r.warnings.join(' ')).toMatch(/malformed/);
    expect(() => parseLrc(null as unknown as string)).not.toThrow();
  });
  it('applies [offset:] and keeps Unicode text', () => {
    const r = parseLrc('[offset:500]\n[00:02.00]こんにちは 世界\n[00:04.00]Привет мир 🌙');
    expect(r.lines[0].timeS).toBeCloseTo(1.5);
    expect(r.lines[0].text).toBe('こんにちは 世界');
    expect(r.lines[1].text).toContain('🌙');
  });
  it('reads enhanced per-word timestamps', () => {
    const r = parseLrc('[00:10.00]<00:10.00>Hello <00:10.50>big <00:11.20>world');
    expect(r.lines[0].words?.map((w) => [w.text, w.timeS])).toEqual([['Hello', 10], ['big', 10.5], ['world', 11.2]]);
    expect(r.lines[0].text).toBe('Hello big world');
  });
  it('keeps empty timestamped lines as instrumental markers', () => {
    const r = parseLrc('[00:01.00]a\n[00:05.00]\n[00:09.00]b');
    expect(r.lines.map((l) => l.text)).toEqual(['a', '', 'b']);
  });
});

describe('plain text', () => {
  it('imports lines and collapses blank runs', () => {
    const r = parsePlainText('\n\nfirst line\n\n\n\nsecond   line\n\n');
    expect(r.ok).toBe(true);
    expect(r.lines).toEqual(['first line', '', 'second line']);
  });
  it('rejects empty text and warns about timestamps', () => {
    expect(parsePlainText('   \n ').ok).toBe(false);
    expect(parsePlainText('[00:01.00] hi').warnings[0]).toMatch(/\.lrc/);
  });
});

describe('import preview', () => {
  it('detects the title from tags, else from the file name', () => {
    expect(buildImportPreview('x.lrc', '[ti:Real Title]\n[ar:A]\n[00:01.00]hello there').meta).toMatchObject({ title: 'Real Title', artist: 'A' });
    expect(buildImportPreview('Some Artist - Some Song.lrc', '[00:01.00]hello there').meta).toMatchObject({ artist: 'Some Artist', title: 'Some Song' });
  });
  it('labels timing honestly', () => {
    expect(buildImportPreview('a.lrc', '[00:01.00]hello there').timingMode).toBe('line-estimated');
    expect(buildImportPreview('a.txt', 'hello there').timingMode).toBe('unsynchronized');
  });
  it('returns helpful errors', () => {
    expect(buildImportPreview('a.lrc', 'no timestamps here').errors[0]).toMatch(/timestamp/i);
    expect(buildImportPreview('a.exe', 'x').errors[0]).toMatch(/Only \.lrc and \.txt/);
    expect(buildImportPreview('a.txt', '   ').ok).toBe(false);
  });
});

describe('file validation (main process)', () => {
  it('accepts .lrc/.txt UTF-8 and returns only the base name', () => {
    const r = validateLyricsFile('C:\\Users\\me\\Music\\a.LRC', enc('[00:01.00]hi'));
    expect(r).toMatchObject({ ok: true, fileName: 'a.LRC', kind: 'lrc' });
    expect(safeBaseName('/etc/passwd.txt')).toBe('passwd.txt');
  });
  it('rejects other extensions, empty, oversized, binary, UTF-16 and invalid UTF-8', () => {
    expect(validateLyricsFile('a.exe', enc('x')).ok).toBe(false);
    expect(validateLyricsFile('a.html', enc('<script>')).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array(0)).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array(MAX_LYRICS_BYTES + 1).fill(65)).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array([65, 0, 66])).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array([0xff, 0xfe, 65, 0])).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array([0xc3, 0x28])).ok).toBe(false);
    expect(validateLyricsFile('a.txt', enc('   \n')).ok).toBe(false);
  });
  it('strips a UTF-8 BOM', () => {
    const r = validateLyricsFile('a.txt', new Uint8Array([0xef, 0xbb, 0xbf, 104, 105]));
    expect(r).toMatchObject({ ok: true, text: 'hi' });
  });
});

describe('lyrics library', () => {
  const memory = (): KeyValueStorage & { data: Map<string, string> } => {
    const data = new Map<string, string>();
    return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
  };
  const entry = (id: string) => ({ id, kind: 'lrc' as const, text: '[00:01.00]hi', meta: { title: 'T' }, trackKeys: [], addedAt: 1 });
  it('persists and reloads entries', () => {
    const st = memory();
    new LyricsLibrary(st).put(entry('a'));
    expect(new LyricsLibrary(st).list().map((e) => e.id)).toEqual(['a']);
  });
  it('survives corrupt or throwing storage', () => {
    const st = memory();
    st.data.set(LIBRARY_KEY, '{not json');
    expect(new LyricsLibrary(st).list()).toEqual([]);
    const bad: KeyValueStorage = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
    expect(new LyricsLibrary(bad).put(entry('a')).ok).toBe(false);
    expect(new LyricsLibrary(null).put(entry('a')).ok).toBe(true);
  });
  it('drops malformed stored entries and keeps a track key on one entry only', () => {
    const st = memory();
    st.data.set(LIBRARY_KEY, JSON.stringify([{ id: 1 }, entry('ok')]));
    const lib = new LyricsLibrary(st);
    expect(lib.list()).toHaveLength(1);
    lib.put(entry('b'));
    lib.associate('ok', 'k');
    lib.associate('b', 'k');
    expect(lib.get('ok')!.trackKeys).toEqual([]);
    expect(lib.get('b')!.trackKeys).toEqual(['k']);
  });
});
