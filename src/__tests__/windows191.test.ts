import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import type { ChildProcess } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { WATCHDOG_MS, WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';
import type { SpawnFn } from '../../electron/media/windowsMediaProvider';
import { buildSmtcScript } from '../../electron/media/smtcScript';
import { isSpotifyApp, parseHelperLine, selectSession } from '../../electron/media/mediaProtocol';
import type { MediaWireState } from '../../electron/media/mediaProtocol';
import { PlaybackClock } from '../engine/playbackClock';
import { MediaTracker } from '../services/media/mediaTracker';

/**
 * 1.9.1 regression tests. Everything here is automated and runs WITHOUT Windows: it exercises the pure selection
 * logic, the process lifecycle with a fake helper, and the clock. It does not prove the PowerShell/WinRT script works
 * on a real machine (see docs/WINDOWS-VERIFICATION-1.9.1.md).
 */
const sess = (o: Partial<MediaWireState> = {}): Record<string, unknown> => ({ app: 'Spotify.exe', title: 'Song', artist: 'Artist', status: 'playing', positionMs: 1000, durationMs: 200000, ...o });
const line = (sessions: unknown[], currentApp?: string): string => JSON.stringify({ v: 1, type: 'snapshot', currentApp, sessions });

describe('1.9.1 Spotify session selection', () => {
  it('recognises Spotify app ids (desktop + Store) and nothing else', () => {
    expect(isSpotifyApp('Spotify.exe')).toBe(true);
    expect(isSpotifyApp('SpotifyAB.SpotifyMusic_zpdnekdrzrea0!Spotify')).toBe(true);
    expect(isSpotifyApp('spotify.exe')).toBe(true);
    for (const other of ['chrome.exe', 'MSEdge', 'VLC', 'Microsoft.ZuneMusic_8wekyb3d8bbwe!Microsoft.ZuneMusic', 'notspotifyplayer', '', undefined]) {
      expect(isSpotifyApp(other as string | undefined)).toBe(false);
    }
  });
  it('ignores unrelated sessions even when Windows calls them current', () => {
    const w = parseHelperLine(line([sess({ app: 'chrome.exe', title: 'Video' })], 'chrome.exe'));
    expect(w).toEqual({ provider: 'available', session: false });
  });
  it('picks Spotify when a browser session is also present', () => {
    const w = parseHelperLine(line([sess({ app: 'chrome.exe', title: 'Video' }), sess()], 'chrome.exe'));
    expect(w).toMatchObject({ session: true, app: 'Spotify.exe', title: 'Song' });
  });
  it('prefers a playing Spotify session over a paused one, then the current one', () => {
    const a = sess({ app: 'Spotify.exe', title: 'Paused', status: 'paused' });
    const b = sess({ app: 'SpotifyAB.SpotifyMusic_x!Spotify', title: 'Playing', status: 'playing' });
    expect(parseHelperLine(line([a, b]))).toMatchObject({ title: 'Playing' });
    expect(parseHelperLine(line([b, a]))).toMatchObject({ title: 'Playing' });
    const c = sess({ app: 'Spotify.exe', title: 'First', status: 'paused' });
    const d = sess({ app: 'SpotifyAB.SpotifyMusic_x!Spotify', title: 'Current', status: 'paused' });
    expect(parseHelperLine(line([c, d], 'SpotifyAB.SpotifyMusic_x!Spotify'))).toMatchObject({ title: 'Current' });
    expect(parseHelperLine(line([c, d]))).toMatchObject({ title: 'First' });
  });
  it('treats a closed Spotify session as no session (stale metadata is not shown)', () => {
    expect(parseHelperLine(line([sess({ status: 'closed' })]))).toEqual({ provider: 'available', session: false });
  });
  it('keeps a Spotify session with missing metadata / position / duration (no crash, honest nulls)', () => {
    const w = parseHelperLine(line([{ app: 'Spotify.exe', status: 'playing' }]));
    expect(w).toMatchObject({ session: true, app: 'Spotify.exe', positionMs: null, durationMs: null });
    expect(w?.title).toBeUndefined();
  });
  it('no sessions at all -> no session; empty and non-array payloads are safe', () => {
    expect(parseHelperLine(line([]))).toEqual({ provider: 'available', session: false });
    expect(parseHelperLine('{"v":1,"type":"snapshot","sessions":"x"}')).toMatchObject({ provider: 'available' });
    expect(parseHelperLine(line([null, 5, 'x', sess()]))).toMatchObject({ session: true });
  });
  it('caps the number of sessions it will consider', () => {
    const many = Array.from({ length: 50 }, () => sess({ app: 'chrome.exe' }));
    many.push(sess({ title: 'Beyond cap' })); // index 50: ignored
    expect(parseHelperLine(line(many))).toEqual({ provider: 'available', session: false });
  });
  it('still understands the 1.6-1.9.0 single-session line, but only for Spotify', () => {
    expect(parseHelperLine('{"v":1,"type":"snapshot","session":true,"app":"Spotify.exe","title":"T","status":"playing"}')).toMatchObject({ session: true, title: 'T' });
    expect(parseHelperLine('{"v":1,"type":"snapshot","session":true,"app":"chrome.exe","title":"T","status":"playing"}')).toEqual({ provider: 'available', session: false });
    expect(parseHelperLine('{"v":1,"type":"snapshot","session":false}')).toEqual({ provider: 'available', session: false });
  });
  it('selectSession is pure and returns a fresh "no session" for an empty list', () => {
    expect(selectSession([])).toEqual({ provider: 'available', session: false });
  });
  it('a Spotify -> browser -> Spotify sequence never leaks the browser track into the tracker', () => {
    const titles: (string | undefined)[] = [];
    const tr = new MediaTracker((e) => { if (e.type === 'track-change') titles.push(e.snapshot.info?.title); });
    const feed = (l: string, at: number): void => { const w = parseHelperLine(l); if (w) tr.push(w, at); };
    feed(line([sess({ title: 'A' })]), 0);
    feed(line([sess({ title: 'A', status: 'paused' }), sess({ app: 'chrome.exe', title: 'Cat video' })], 'chrome.exe'), 1000);
    feed(line([sess({ title: 'B' })]), 2000);
    expect(titles).toEqual(['A', 'B']);
  });
});

describe('1.9.1 SMTC script', () => {
  const script = buildSmtcScript(4242);
  it('enumerates all sessions, is still strictly read-only, and has no network/audio/process-control calls', () => {
    expect(script).toContain('GetSessions()');
    expect(script).toContain('$parentPid = 4242');
    expect(script).not.toMatch(/TryPlayAsync|TryPauseAsync|TrySkip|TryChangePlayback|TryTogglePlayPause|TryStop|Invoke-WebRequest|Invoke-RestMethod|Net\.WebClient|Start-Process|Stop-Process|Get-Process\s+-Name|taskkill|AudioClient|loopback/i);
  });
  it('exits when the parent dies and recycles itself after repeated WinRT failures', () => {
    expect(script).toMatch(/Get-Process -Id \$parentPid[^\n]*exit 0/);
    expect(script).toMatch(/\$errors -ge 5\) \{ exit 2 \}/);
  });
  it('guards against an absurd LastUpdatedTime extrapolation', () => {
    expect(script).toMatch(/\$delta -gt 0 -and \$delta -lt 21600000/);
  });
});

type FakeChild = ChildProcess & { out: PassThrough; killed: boolean; killCount: number };
const harness = () => {
  const children: FakeChild[] = [];
  const spawn: SpawnFn = () => {
    const ee = new EventEmitter() as FakeChild;
    ee.out = new PassThrough();
    ee.killed = false;
    ee.killCount = 0;
    (ee as unknown as { stdout: PassThrough }).stdout = ee.out;
    (ee as unknown as { stderr: PassThrough }).stderr = new PassThrough();
    (ee as unknown as { kill: () => boolean }).kill = () => { ee.killed = true; ee.killCount++; return true; };
    children.push(ee);
    return ee;
  };
  const timers: { id: number; fn: () => void; ms: number; live: boolean }[] = [];
  const setTimer = (fn: () => void, ms: number): number => { const id = timers.length; timers.push({ id, fn, ms, live: true }); return id; };
  const clearTimer = (h: unknown): void => { const t = timers[h as number]; if (t) t.live = false; };
  const fire = (ms?: number): void => timers.filter((t) => t.live && (ms === undefined || t.ms === ms)).forEach((t) => { t.live = false; t.fn(); });
  return { children, spawn, timers, setTimer, clearTimer, fire };
};

describe('1.9.1 helper process lifecycle', () => {
  it('start() twice never spawns a second helper', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    p.start();
    expect(h.children).toHaveLength(1);
    p.stop();
  });
  it('REGRESSION: an "error" event followed by "exit" schedules exactly one restart (no duplicate polling)', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, backoffMs: [10, 20], setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    h.children[0].emit('error', new Error('boom'));
    h.children[0].emit('exit', 1);
    h.fire(10);
    expect(h.children).toHaveLength(2);
    expect(h.children[0].killed).toBe(true); // the failed helper is not left running
    p.stop();
  });
  it('REGRESSION: a late "error" from an old helper does not tear down its replacement', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, backoffMs: [10], setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    h.children[0].emit('exit', 1);
    h.fire(10);
    expect(h.children).toHaveLength(2);
    expect(() => h.children[0].emit('error', new Error('late'))).not.toThrow();
    expect(h.children[1].killed).toBe(false);
    expect(h.children).toHaveLength(2);
    p.stop();
  });
  it('stop() kills only its own helper, removes listeners, cancels timers and stays quiet afterwards', () => {
    const h = harness();
    const seen: MediaWireState[] = [];
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, backoffMs: [10], setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.subscribe((s) => seen.push(s));
    p.start();
    const c = h.children[0];
    p.stop();
    expect(c.killCount).toBe(1);
    expect(c.out.listenerCount('data')).toBe(0);
    expect(c.listenerCount('exit')).toBe(0);
    expect(h.timers.every((t) => !t.live)).toBe(true);
    const before = seen.length;
    c.out.write(line([sess()]) + '\n');
    c.emit('exit', 0);
    h.fire();
    expect(seen).toHaveLength(before);
    expect(h.children).toHaveLength(1);
  });
  it('stop() is idempotent and start() after stop() launches exactly one new helper', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    p.stop();
    p.stop();
    expect(h.children[0].killCount).toBe(1);
    p.start();
    expect(h.children).toHaveLength(2);
    p.stop();
  });
  it('a hung helper (no output) is replaced by the watchdog, and stale metadata is withdrawn', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, backoffMs: [10], setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    h.children[0].out.write(line([sess()]) + '\n');
    expect(p.getState()).toMatchObject({ session: true, title: 'Song' });
    h.fire(WATCHDOG_MS);
    expect(h.children[0].killed).toBe(true);
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'helper-failed', session: false });
    h.fire(10);
    expect(h.children).toHaveLength(2);
    p.stop();
  });
  it('a helper that never prints anything at all is also replaced by the watchdog', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, backoffMs: [10], setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    h.fire(WATCHDOG_MS);
    expect(h.children[0].killed).toBe(true);
    h.fire(10);
    expect(h.children).toHaveLength(2);
    p.stop();
  });
  it('output keeps the watchdog quiet (it is re-armed on every line)', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    h.children[0].out.write(line([sess()]) + '\n');
    h.children[0].out.write(line([sess({ positionMs: 5000 })]) + '\n');
    expect(h.timers.filter((t) => t.live && t.ms === WATCHDOG_MS)).toHaveLength(1);
    h.fire(WATCHDOG_MS - 1); // nothing due
    expect(h.children).toHaveLength(1);
    p.stop();
  });
  it('recovers after a temporary failure: the session reappears from the restarted helper', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, backoffMs: [10], setTimer: h.setTimer, clearTimer: h.clearTimer });
    p.start();
    h.children[0].out.write(line([sess()]) + '\n');
    h.children[0].emit('exit', 1);
    expect(p.getState()?.provider).toBe('unavailable');
    h.fire(10);
    h.children[1].out.write(line([sess({ title: 'After restart' })]) + '\n');
    expect(p.getState()).toMatchObject({ provider: 'available', session: true, title: 'After restart' });
    p.stop();
  });
  it('Spotify closing, then restarting, is reported as none -> active', () => {
    const h = harness();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: h.spawn, parentPid: 1, setTimer: h.setTimer, clearTimer: h.clearTimer });
    const sessions: boolean[] = [];
    p.subscribe((s) => sessions.push(s.session));
    p.start();
    const out = h.children[0].out;
    out.write(line([sess()]) + '\n');
    out.write(line([]) + '\n');
    out.write(line([sess({ title: 'Back' })]) + '\n');
    expect(sessions).toEqual([true, false, true]);
    p.stop();
  });
});

describe('1.9.1 playback clock diagnostics', () => {
  const sample = (positionMs: number | null, at: number, playing = true, trackKey: string | null = 'k') => ({ positionMs, durationMs: 200000, playing, trackKey, at });
  it('is idle before any report and reports no confirmed position', () => {
    const d = new PlaybackClock().diagnostics(0);
    expect(d).toMatchObject({ state: 'idle', estimatedPositionMs: null, lastConfirmedPositionMs: null, lastReportAt: null, lastDriftMs: null, lastObserveKind: null, quality: 'unavailable' });
  });
  it('distinguishes the estimated position from the last confirmed one and counts time since the report', () => {
    const c = new PlaybackClock();
    c.observe(sample(10_000, 1000));
    const d = c.diagnostics(3000);
    expect(d).toMatchObject({ state: 'playing', lastConfirmedPositionMs: 10_000, lastReportAt: 1000, sinceLastReportMs: 2000, trackKey: 'k', durationMs: 200000 });
    expect(d.estimatedPositionMs).toBe(12_000);
  });
  it('records drift and how it was corrected (ignored / slew / seek)', () => {
    const c = new PlaybackClock();
    c.observe(sample(10_000, 0));
    c.observe(sample(11_050, 1000)); // predicted 11_000, drift +50 -> ignored
    expect(c.diagnostics(1000)).toMatchObject({ lastDriftMs: 50, lastObserveKind: 'ignored', pendingSlewMs: 0 });
    c.observe(sample(12_500, 2000)); // predicted 12_000, drift +500 -> slew
    const d = c.diagnostics(2000);
    expect(d.lastObserveKind).toBe('slew');
    expect(d.lastDriftMs).toBe(500);
    expect(d.pendingSlewMs).toBeCloseTo(500, 0);
    c.observe(sample(60_000, 3000)); // seek
    expect(c.diagnostics(3000)).toMatchObject({ lastObserveKind: 'seek', lastConfirmedPositionMs: 60_000 });
  });
  it('shows paused state and a frozen estimate while paused', () => {
    const c = new PlaybackClock();
    c.observe(sample(10_000, 0));
    c.observe(sample(11_000, 1000, false));
    expect(c.diagnostics(9000)).toMatchObject({ state: 'paused', estimatedPositionMs: 11_000, lastConfirmedPositionMs: 11_000 });
  });
  it('rejected reports (missing position) leave the last confirmed position untouched', () => {
    const c = new PlaybackClock();
    c.observe(sample(10_000, 0));
    c.observe(sample(null, 1000));
    expect(c.diagnostics(1000)).toMatchObject({ lastObserveKind: 'rejected', lastConfirmedPositionMs: 10_000 });
  });
  it('a track change clears all diagnostics from the previous track', () => {
    const c = new PlaybackClock();
    c.observe(sample(150_000, 0, true, 'old'));
    c.observe(sample(500, 1000, true, 'new'));
    const d = c.diagnostics(1000);
    expect(d).toMatchObject({ trackKey: 'new', lastConfirmedPositionMs: 500, lastDriftMs: 0 });
  });
  it('diagnostics never mutate the clock', () => {
    const c = new PlaybackClock();
    c.observe(sample(10_000, 0));
    const before = c.read(5000);
    c.diagnostics(5000);
    c.diagnostics(9000);
    expect(c.read(5000)).toEqual(before);
  });
  it('goes stale then unavailable when the player stops reporting while playing', () => {
    const c = new PlaybackClock();
    c.observe(sample(10_000, 0));
    expect(c.diagnostics(6000).quality).toBe('stale');
    expect(c.diagnostics(25_000)).toMatchObject({ quality: 'unavailable', estimatedPositionMs: null, lastConfirmedPositionMs: 10_000 });
  });
});

describe('1.9.1 packaging configuration', () => {
  it('does not delete user data on uninstall and has a well-formed version', async () => {
    const fs = await import('node:fs');
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(pkg.build.nsis.deleteAppDataOnUninstall).toBe(false);
    expect(pkg.build.nsis.createDesktopShortcut).toBe('always');
    expect(pkg.build.nsis.createStartMenuShortcut).toBe(true);
    expect(pkg.build.win.target[0].arch).toEqual(['x64']);
  });
  it('the main process stops the helper on every exit path and never signals other processes', async () => {
    const fs = await import('node:fs');
    const main = fs.readFileSync('electron/main.ts', 'utf8');
    expect(main).toMatch(/before-quit/);
    expect(main).toMatch(/will-quit/);
    for (const file of ['electron/main.ts', 'electron/media/windowsMediaProvider.ts', 'electron/media/smtcScript.ts']) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src).not.toMatch(/process\.kill\(|taskkill|Stop-Process|killall/i);
    }
  });
});
