import { describe, expect, it } from 'vitest';
import type { ChildProcess } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { parseHelperLine, sameMediaState, sanitizeMediaState } from '../../electron/media/mediaProtocol';
import { buildSmtcScript, encodePowerShell } from '../../electron/media/smtcScript';
import { WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';
import type { SpawnFn } from '../../electron/media/windowsMediaProvider';
import { MediaTracker, estimatePosition, toSnapshot } from '../services/media/mediaTracker';
import type { MediaEvent, MediaWireState } from '../types/media';
import { MEDIA_UNAVAILABLE, NO_MEDIA, nowPlayingView } from '../services/nowPlayingView';
import { EMPTY_SNAPSHOT } from '../services/media/mediaTracker';
import type { MusicViewState } from '../services/musicSession';

const wire = (o: Partial<MediaWireState> = {}): MediaWireState => ({ provider: 'available', session: true, title: 'Song A', artist: 'Artist', status: 'playing', positionMs: 1000, durationMs: 200000, ...o });

describe('media protocol sanitising', () => {
  it('drops unknown fields, control characters and absurd numbers', () => {
    const s = sanitizeMediaState({ provider: 'available', session: true, title: 'Hi\u0000\u202e there', evil: 'x', status: 'weird', positionMs: -5, durationMs: 1e12 });
    expect(s).toEqual({ provider: 'available', session: true, title: 'Hi there', status: 'unknown', positionMs: null, durationMs: null });
    expect(sanitizeMediaState('nope')).toBeNull();
    expect(sanitizeMediaState({ provider: 'x' })).toBeNull();
    expect(sanitizeMediaState({ provider: 'available', session: true, title: 'a'.repeat(5000) })!.title).toHaveLength(300);
  });
  it('parses helper lines defensively', () => {
    expect(parseHelperLine('{"v":1,"type":"snapshot","session":false}')).toEqual({ provider: 'available', session: false });
    expect(parseHelperLine('{"v":1,"type":"error"}')).toMatchObject({ provider: 'unavailable' });
    expect(parseHelperLine('garbage')).toBeNull();
    expect(parseHelperLine('{"v":2,"type":"snapshot"}')).toBeNull();
    expect(parseHelperLine('{bad json')).toBeNull();
    expect(parseHelperLine('{' + 'x'.repeat(9000))).toBeNull();
  });
  it('treats positions within the same second as equal (duplicate IPC suppression)', () => {
    expect(sameMediaState(wire({ positionMs: 1100 }), wire({ positionMs: 1900 }))).toBe(true);
    expect(sameMediaState(wire({ positionMs: 1100 }), wire({ positionMs: 2100 }))).toBe(false);
    expect(sameMediaState(wire(), wire({ title: 'Other' }))).toBe(false);
  });
  it('the PowerShell helper is a fixed read-only script', () => {
    const script = buildSmtcScript(1234);
    expect(script).toContain('$parentPid = 1234');
    expect(script).toMatch(/GlobalSystemMediaTransportControlsSessionManager/);
    expect(script).not.toMatch(/TryPlayAsync|TryPauseAsync|TrySkip|TryChangePlayback|Invoke-WebRequest|Net\.WebClient|Start-Process|AudioClient|loopback/i);
    expect(() => buildSmtcScript(0)).toThrow();
    expect(() => buildSmtcScript(Number.NaN)).toThrow();
    expect(Buffer.from(encodePowerShell('ab'), 'base64').toString('utf16le')).toBe('ab');
  });
});

describe('Windows media provider (fake helper process)', () => {
  const fakeSpawn = () => {
    const children: (ChildProcess & { out: PassThrough })[] = [];
    const spawn: SpawnFn = () => {
      const ee = new EventEmitter() as ChildProcess & { out: PassThrough };
      ee.out = new PassThrough();
      (ee as unknown as { stdout: PassThrough }).stdout = ee.out;
      (ee as unknown as { stderr: PassThrough }).stderr = new PassThrough();
      (ee as unknown as { kill: () => boolean }).kill = () => true;
      children.push(ee);
      return ee;
    };
    return { spawn, children };
  };
  const manual = () => {
    const q: (() => void)[] = [];
    return { setTimer: (fn: () => void) => { q.push(fn); return 0; }, clearTimer: () => undefined, run: () => q.splice(0).forEach((f) => f()) };
  };

  it('reports unsupported on non-Windows without spawning', () => {
    const { spawn, children } = fakeSpawn();
    const p = new WindowsMediaProvider({ platform: 'linux', spawn });
    p.start();
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'unsupported-platform' });
    expect(children).toHaveLength(0);
  });
  it('forwards sanitised states, ignores junk lines and de-duplicates identical states', () => {
    const { spawn, children } = fakeSpawn();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn, parentPid: 1 });
    const seen: MediaWireState[] = [];
    p.subscribe((s) => seen.push(s));
    p.start();
    const line = '{"v":1,"type":"snapshot","session":true,"app":"Spotify.exe","title":"T","artist":"A","status":"playing","positionMs":1000,"durationMs":9000}\n';
    children[0].out.write('not json\n' + line + line.replace('1000', '1400') + '{"v":1,"type":"snapshot","session":false}\n');
    expect(seen.map((s) => s.session)).toEqual([true, false]);
    p.stop();
  });
  it('survives helper failure: unavailable state, restart with backoff, then gives up gracefully', () => {
    const { spawn, children } = fakeSpawn();
    const t = manual();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn, parentPid: 1, backoffMs: [10, 20], ...t });
    p.start();
    children[0].emit('exit', 1);
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'helper-failed' });
    t.run();
    expect(children).toHaveLength(2);
    children[1].emit('exit', 1);
    t.run();
    expect(children).toHaveLength(3);
    children[2].emit('exit', 1);
    t.run();
    expect(children).toHaveLength(3); // exhausted: stays unavailable, no crash, no spin
    expect(p.getState()?.provider).toBe('unavailable');
  });
  it('a spawn error becomes an unavailable state, never an exception', () => {
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: () => { throw new Error('ENOENT'); }, parentPid: 1 });
    expect(() => p.start()).not.toThrow();
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'helper-start-failed' });
  });
});

describe('media tracker', () => {
  const run = () => {
    const events: MediaEvent[] = [];
    const tr = new MediaTracker((e) => events.push(e));
    return { tr, events, types: () => events.map((e) => e.type) };
  };
  it('metadata available: one track-change', () => {
    const { tr, events } = run();
    tr.push(wire(), 0);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(1);
    expect(tr.snapshot).toMatchObject({ presence: 'active', info: { title: 'Song A', artist: 'Artist' }, trackKey: expect.any(String) });
  });
  it('metadata unavailable: no session / session without a title / provider down', () => {
    const { tr } = run();
    tr.push({ provider: 'available', session: false }, 0);
    expect(tr.snapshot.presence).toBe('none');
    tr.push({ provider: 'available', session: true, app: 'x.exe', status: 'playing' }, 1);
    expect(tr.snapshot.presence).toBe('no-metadata');
    tr.push({ provider: 'unavailable', reason: 'helper-failed', session: false }, 2);
    expect(tr.snapshot.presence).toBe('unavailable');
  });
  it('does not emit duplicate track-change events for repeated identical states', () => {
    const { tr, events } = run();
    for (let i = 0; i < 5; i++) tr.push(wire({ positionMs: 1000 + i * 1000 }), i * 1000);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(1);
  });
  it('treats title variants of the same song as the same track (no spurious change)', () => {
    const { tr, events } = run();
    tr.push(wire({ title: 'Song A' }), 0);
    tr.push(wire({ title: 'Song A - Remastered 2011' }), 1000);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(1);
  });
  it('detects pause and resume', () => {
    const { tr, events } = run();
    tr.push(wire(), 0);
    tr.push(wire({ status: 'paused' }), 1000);
    tr.push(wire({ status: 'playing' }), 2000);
    expect(events.filter((e) => e.type === 'status-change').map((e) => (e as { snapshot: { status: string } }).snapshot.status)).toEqual(['paused', 'playing']);
  });
  it('rapid track changes yield one ordered event per distinct track', () => {
    const { tr, events } = run();
    for (const t of ['A', 'B', 'C']) tr.push(wire({ title: t }), 0);
    expect(events.filter((e) => e.type === 'track-change').map((e) => (e as { snapshot: { info: { title: string } } }).snapshot.info.title)).toEqual(['A', 'B', 'C']);
  });
  it('session disappearance emits session-lost; the same track returning does not look like a new track', () => {
    const { tr, events, types } = run();
    tr.push(wire(), 0);
    tr.push({ provider: 'available', session: false }, 1000);
    expect(types()).toContain('session-lost');
    tr.push(wire({ positionMs: 5000 }), 2000);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(1);
  });
  it('a restart of the same track (repeat) is reported as a track-change', () => {
    const { tr, events } = run();
    tr.push(wire({ positionMs: 190000 }), 0);
    tr.push(wire({ positionMs: 500 }), 1000);
    expect(events.filter((e) => e.type === 'track-change')).toHaveLength(1);
  });
  it('extrapolates position only while playing and clamps to the duration', () => {
    const playing = toSnapshot(wire({ positionMs: 1000 }), 100);
    expect(estimatePosition(playing, 600)).toBe(1500);
    expect(estimatePosition(toSnapshot(wire({ status: 'paused', positionMs: 1000 }), 100), 5000)).toBe(1000);
    expect(estimatePosition(toSnapshot(wire({ positionMs: 199900 }), 0), 5000)).toBe(200000);
    expect(estimatePosition(toSnapshot(wire({ positionMs: null }), 0), 5000)).toBeNull();
  });
});

describe('Now Playing view-model (renderer text)', () => {
  const st = (media: MusicViewState['media'], lyrics: MusicViewState['lyrics'] = { phase: 'idle', discovery: 'IDLE', candidates: [] }): MusicViewState => ({ source: 'demo', media, lyrics });
  it('shows the exact placeholder messages and never invents details', () => {
    expect(nowPlayingView(st(EMPTY_SNAPSHOT), 0)).toMatchObject({ headline: NO_MEDIA, detail: '', playback: '', hasTrack: false });
    expect(nowPlayingView(st(toSnapshot({ provider: 'unavailable', reason: 'helper-failed', session: false }, 0)), 0).headline).toBe(MEDIA_UNAVAILABLE);
    expect(nowPlayingView(st(toSnapshot({ provider: 'available', session: true, app: 'x' }, 0)), 0)).toMatchObject({ headline: MEDIA_UNAVAILABLE, detail: '', playback: '' });
  });
  it('shows title, artist, album, status and position when available', () => {
    const v = nowPlayingView(st(toSnapshot(wire({ album: 'Alb', positionMs: 65000, durationMs: 200000 }), 0)), 0);
    expect(v).toMatchObject({ headline: 'Song A', detail: 'Artist · Alb', playback: 'Playing · 1:05 / 3:20' });
  });
  it('omits the position when the source does not expose it', () => {
    const v = nowPlayingView(st(toSnapshot(wire({ positionMs: null, durationMs: null, status: 'paused' }), 0)), 0);
    expect(v.playback).toBe('Paused');
  });
  it('is honest about lyrics: missing, estimated, unsynchronized', () => {
    const media = toSnapshot(wire(), 0);
    expect(nowPlayingView(st(media, { phase: 'missing', discovery: 'NO_LYRICS', candidates: [] }), 0).lyrics).toBe('Lyrics unavailable');
    expect(nowPlayingView(st(media, { phase: 'ready', discovery: 'READY', timingMode: 'line-estimated', candidates: [] }), 0).lyrics).toMatch(/estimated/);
    expect(nowPlayingView(st(media, { phase: 'ready', discovery: 'READY', timingMode: 'unsynchronized', candidates: [] }), 0).lyrics).toMatch(/not timed/);
  });
});
