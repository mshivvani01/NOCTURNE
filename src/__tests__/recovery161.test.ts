import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { MAX_LYRICS_BYTES, parseLyricsImportResponse, sanitizeLyricsText, validateLyricsFile } from '../../electron/lyricsFile';
import { sanitizeMediaState } from '../../electron/media/mediaProtocol';
import { parseLrc } from '../services/lyrics/lrcParser';
import { buildFromLrc } from '../services/timeline/lyricsToTimeline';
import { MediaTracker } from '../services/media/mediaTracker';
import type { MediaEvent, MediaWireState } from '../types/media';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import { LocalLibraryProvider } from '../providers/lyrics/localLibraryProvider';
import { LyricsLibrary } from '../services/lyrics/lyricsLibrary';
import { LyricsResolver } from '../services/lyrics/lyricsResolver';
import { MusicSession } from '../services/musicSession';
import type { MediaMetadataProvider } from '../types/media';
import { DEFAULT_SEQUENCE } from '../data/demoLyrics';

const enc = (s: string): Uint8Array => new TextEncoder().encode(s);
const bytes = (...n: number[]): Uint8Array => Uint8Array.from(n);

describe('1.6.1 lyrics file validation', () => {
  it('accepts only .lrc and .txt, case-insensitively, and reports the kind', () => {
    expect(validateLyricsFile('a.LRC', enc('[00:01.00]hi'))).toMatchObject({ ok: true, kind: 'lrc', fileName: 'a.LRC' });
    expect(validateLyricsFile('a.txt', enc('hi'))).toMatchObject({ ok: true, kind: 'txt' });
    for (const bad of ['a.mp3', 'a.lrc.exe', 'a', 'a.html', '.lrc.']) expect(validateLyricsFile(bad, enc('hi')).ok, bad).toBe(false);
  });
  it('never returns directory components, even for hostile names', () => {
    const r = validateLyricsFile('C:\\Users\\me\\..\\..\\secret\\song.txt', enc('hi'));
    expect(r).toMatchObject({ ok: true, fileName: 'song.txt' });
    expect(validateLyricsFile('/etc/passwd/../x.lrc', enc('[00:01.00]x'))).toMatchObject({ fileName: 'x.lrc' });
  });
  it('enforces the size limit and rejects empty files', () => {
    expect(validateLyricsFile('a.txt', new Uint8Array(0)).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array(MAX_LYRICS_BYTES + 1).fill(65)).ok).toBe(false);
    expect(validateLyricsFile('a.txt', new Uint8Array(MAX_LYRICS_BYTES).fill(65)).ok).toBe(true);
  });
  it('rejects invalid UTF-8, UTF-16 and binary content', () => {
    expect(validateLyricsFile('a.txt', bytes(0xc3, 0x28)).ok).toBe(false);
    expect(validateLyricsFile('a.txt', bytes(0xff, 0xfe, 0x41, 0x00)).ok).toBe(false);
    expect(validateLyricsFile('a.txt', bytes(0x41, 0x00, 0x42)).ok).toBe(false);
  });
  it('strips control and bidi-override characters, normalises line endings, keeps ZWJ/ZWNJ and Tamil text', () => {
    const tamil = 'வணக்கம் உலகம்';
    const r = validateLyricsFile('a.txt', enc(`\ufeffline\u0007 one\r\nline\u202e two\rA\u200d\u200cB\u2028${tamil}`));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.text).toBe(`line one\nline two\nA\u200d\u200cB\n${tamil}`);
      // eslint-disable-next-line no-control-regex
      expect(r.text).not.toMatch(/[\u0000-\u0008\u000b-\u001f\u202e\ufeff]/);
    }
  });
  it('rejects text that is mostly control characters', () => {
    const noisy = 'ab' + '\u0001'.repeat(50);
    expect(validateLyricsFile('a.txt', enc(noisy)).ok).toBe(false);
    expect(sanitizeLyricsText('a\u0001b').removed).toBe(1);
  });
  it('rejects a file that only contains stripped characters', () => {
    expect(validateLyricsFile('a.txt', enc('\u200b\u200e \n')).ok).toBe(false);
  });
});

describe('1.6.1 strict import-response validation', () => {
  const good = { ok: true, fileName: 'a.lrc', kind: 'lrc', text: '[00:01.00]x' };
  it('accepts the three legitimate shapes and drops unknown fields', () => {
    expect(parseLyricsImportResponse({ ...good, path: 'C:\\secret' })).toEqual(good);
    expect(parseLyricsImportResponse({ canceled: true })).toEqual({ canceled: true });
    expect(parseLyricsImportResponse({ ok: false, error: 'no' })).toEqual({ ok: false, error: 'no' });
  });
  it('rejects anything else', () => {
    for (const bad of [null, undefined, 5, 'x', [], {}, { ok: true }, { ...good, kind: 'exe' }, { ...good, kind: 'txt' }, { ...good, fileName: 'x/a.lrc' }, { ...good, fileName: 'C:\\a.lrc' }, { ...good, text: '' }, { ...good, text: 5 }, { ...good, text: 'a'.repeat(MAX_LYRICS_BYTES + 1) }]) {
      expect(parseLyricsImportResponse(bad), JSON.stringify(bad)?.slice(0, 60)).toBeNull();
    }
  });
  it('caps error text', () => {
    const r = parseLyricsImportResponse({ ok: false, error: 'e'.repeat(1000) });
    expect(r && 'error' in r && r.error.length).toBe(300);
  });
});

describe('1.6.1 preload whitelist mirrors the main-process sanitiser', () => {
  // The sandboxed preload cannot import modules, so its copy is evaluated here and compared with the real one.
  const src = readFileSync(new URL('../../electron/preload.ts', import.meta.url), 'utf8');
  const start = src.indexOf('const MEDIA_STATUSES');
  const end = src.indexOf('/** Strict shape check of the lyrics-import result');
  const js = ts.transpileModule(src.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
  const cleanMedia = new Function(`${js}\nreturn cleanMedia;`)() as (s: unknown) => unknown;
  const samples: unknown[] = [
    { provider: 'available', session: true, title: 'Hi\u0000\u202e there', evil: 'x', status: 'weird', positionMs: -5, durationMs: 1e12 },
    { provider: 'available', session: true, title: 'T', artist: 'A', album: 'B', app: 'Spotify.exe', status: 'playing', positionMs: 1500.4, durationMs: 200000 },
    { provider: 'available', session: false, title: 'ignored' },
    { provider: 'unavailable', reason: 'nope', extra: 1 },
    { provider: 'unavailable', reason: 'unsupported-platform' },
    { provider: 'available', session: true, title: 'a'.repeat(5000) },
  ];
  it('produces the same result as sanitizeMediaState for every sample', () => {
    for (const s of samples) expect(cleanMedia(s)).toEqual(sanitizeMediaState(s));
  });
  it('rejects non-objects and unknown providers', () => {
    expect(cleanMedia('x')).toBeNull();
    expect(cleanMedia({ provider: 'other' })).toBeNull();
  });
});

describe('1.6.1 enhanced LRC', () => {
  it('keeps words that precede the first word tag instead of dropping them', () => {
    const p = parseLrc('[00:10.00]Hello <00:10.50>big <00:11.00>world');
    expect(p.lines[0].text).toBe('Hello big world');
    expect(p.lines[0].words?.map((w) => [w.text, w.timeS])).toEqual([['Hello', 10], ['big', 10.5], ['world', 11]]);
  });
  it('word timestamps stay exact and the mode is word-exact', () => {
    const b = buildFromLrc('[00:01.00]<00:01.00>one <00:02.25>two <00:03.50>three\n[00:05.00]<00:05.10>four');
    expect(b.timingMode).toBe('word-exact');
    expect(b.words.map((w) => [w.text, w.time])).toEqual([['one', 1], ['two', 2.25], ['three', 3.5], ['four', 5.1]]);
  });
  it('an invalid word tag does not discard the words after it', () => {
    const p = parseLrc('[00:01.00]<00:01.00>a <00:99.00>b <00:02.00>c');
    expect(p.lines[0].words?.map((w) => w.text)).toEqual(['a', 'b', 'c']);
  });
  it('ordinary LRC is estimated; mixed files are labelled mixed', () => {
    expect(buildFromLrc('[00:01.00]a b c\n[00:05.00]d e').timingMode).toBe('line-estimated');
    expect(buildFromLrc('[00:01.00]a b\n[00:05.00]<00:05.00>d <00:05.50>e').timingMode).toBe('mixed');
  });
});

const wire = (o: Partial<MediaWireState> = {}): MediaWireState => ({ provider: 'available', session: true, title: 'Song A', artist: 'Artist A', status: 'playing', positionMs: 0, durationMs: 60000, ...o });

describe('1.6.1 track-change handling without usable metadata', () => {
  it('a session without a title is not "the same track": the same song returning is a new track-change', () => {
    const events: MediaEvent[] = [];
    const tr = new MediaTracker((e) => events.push(e));
    tr.push(wire(), 0);
    tr.push(wire({ title: undefined, artist: undefined }), 100);
    tr.push(wire(), 200);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(2);
  });
  it('a vanished session returning with the same song still resumes without a new track-change', () => {
    const events: MediaEvent[] = [];
    const tr = new MediaTracker((e) => events.push(e));
    tr.push(wire(), 0);
    tr.push({ provider: 'available', session: false }, 100);
    tr.push(wire({ positionMs: 5000 }), 200);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(1);
  });
});

function sessionSetup() {
  let push: (s: MediaWireState) => void = () => undefined;
  const provider: MediaMetadataProvider = { id: 'fake', subscribe: (l) => { push = l; return () => undefined; } };
  const timeline = new LyricsTimelineEngine();
  const library = new LyricsLibrary(null);
  library.put({ id: 'a', kind: 'lrc', text: '[00:00.00]alpha beta gamma\n[00:10.00]delta epsilon', meta: { title: 'Song A', artist: 'Artist A' }, trackKeys: [], addedAt: 1 });
  const s = new MusicSession({ timeline, provider, resolver: new LyricsResolver([new LocalLibraryProvider(library)]), library, loadDemo: () => { timeline.load(DEFAULT_SEQUENCE); }, now: () => 0 });
  s.start();
  return { s, push: (w: MediaWireState) => push(w), timeline, settle: () => new Promise((r) => setTimeout(r, 0)) };
}

describe('1.6.1 stale lyrics', () => {
  it('a title-less session clears the previous song and restores the demo (no stale lyrics)', async () => {
    const { s, push, timeline, settle } = sessionSetup();
    push(wire({ positionMs: 3000 }));
    await settle();
    expect(s.getState().source).toBe('music');
    push(wire({ title: undefined, artist: undefined }));
    expect(s.getState().source).toBe('music');
    expect(s.getState().lyrics.phase).toBe('idle');
    expect(timeline.getSnapshot().total).toBe(0);
  });
  it('the same song coming back after a title-less gap reloads its lyrics', async () => {
    const { s, push, settle } = sessionSetup();
    push(wire());
    await settle();
    push(wire({ title: undefined, artist: undefined }));
    push(wire());
    await settle();
    expect(s.getState().source).toBe('music');
    expect(s.getState().lyrics.phase).toBe('ready');
  });
  it('a resolve that finishes after the player went title-less is discarded', async () => {
    const { s, push, settle } = sessionSetup();
    push(wire());
    push(wire({ title: undefined, artist: undefined })); // before the async resolve settles
    await settle();
    expect(s.getState().source).toBe('music');
    expect(s.getState().lyrics.phase).toBe('idle');
  });
});
