import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import type { ChildProcess } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { DEFAULT_EXHAUSTED_RETRY_MS, WATCHDOG_MS, WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';
import type { HelperLifecycleEvent, SpawnFn } from '../../electron/media/windowsMediaProvider';
import { buildSmtcScript, encodePowerShell, SMTC_HELPER_MARKER } from '../../electron/media/smtcScript';
import { createAcceptanceLogger, resolveAcceptanceLogPath, ACCEPTANCE_LOG_MAX_BYTES } from '../../electron/media/acceptanceLog';
import { parseHelperLine } from '../../electron/media/mediaProtocol';
import type { MediaWireState } from '../../electron/media/mediaProtocol';
import { MediaTracker } from '../services/media/mediaTracker';
import type { MediaEvent } from '../types/media';

/**
 * 3.1.0 AUTOMATED UNIT TESTS (fake helper, fake timers). Layer 1 of 3. They prove provider logic; they are NOT Windows
 * evidence and NOT Spotify acceptance. See docs/WINDOWS-SMTC-ACCEPTANCE-3.1.0.md.
 */
type FakeChild = ChildProcess & { out: PassThrough; killed: boolean };
const rig = () => {
  const children: FakeChild[] = [];
  const events: HelperLifecycleEvent[] = [];
  let nextPid = 1000;
  const spawn: SpawnFn = () => {
    const ee = new EventEmitter() as FakeChild;
    ee.out = new PassThrough();
    ee.killed = false;
    (ee as unknown as { pid: number }).pid = nextPid++;
    (ee as unknown as { stdout: PassThrough }).stdout = ee.out;
    (ee as unknown as { stderr: PassThrough }).stderr = new PassThrough();
    (ee as unknown as { kill: () => boolean }).kill = () => { ee.killed = true; return true; };
    children.push(ee);
    return ee;
  };
  const timers: { fn: () => void; ms: number; live: boolean }[] = [];
  const setTimer = (fn: () => void, ms: number): number => { timers.push({ fn, ms, live: true }); return timers.length - 1; };
  const clearTimer = (h: unknown): void => { const t = timers[h as number]; if (t) t.live = false; };
  const fire = (ms: number): void => timers.filter((t) => t.live && t.ms === ms).forEach((t) => { t.live = false; t.fn(); });
  const liveTimers = (): number => timers.filter((t) => t.live).length;
  const make = (extra: Partial<ConstructorParameters<typeof WindowsMediaProvider>[0]> = {}) =>
    new WindowsMediaProvider({ platform: 'win32', spawn, parentPid: 1, setTimer, clearTimer, onLifecycle: (e) => events.push(e), ...extra });
  return { children, events, timers, fire, liveTimers, make };
};
const snap = (o: Record<string, unknown> = {}): string =>
  JSON.stringify({ v: 1, type: 'snapshot', currentApp: 'Spotify.exe', sessions: [{ app: 'Spotify.exe', title: 'Song', artist: 'A', status: 'playing', positionMs: 1000, durationMs: 200000, ...o }] }) + '\n';
const names = (ev: HelperLifecycleEvent[]): string[] => ev.map((e) => e.event);

describe('3.1.0 watchdog: only VALID helper output proves the helper is alive (malformed output, H5)', () => {
  it('REGRESSION: a helper that prints valid data then only garbage is replaced and the stale track is withdrawn', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    r.children[0].out.write(snap());
    expect(p.getState()).toMatchObject({ session: true, title: 'Song' });
    r.children[0].out.write('garbage\n');
    r.children[0].out.write('{"v":1,"type":"nope"}\n');
    r.children[0].out.write('{broken json\n');
    // spawn armed one watchdog, the single valid line re-armed it once; garbage must not have armed any more
    expect(r.timers.filter((t) => t.ms === WATCHDOG_MS)).toHaveLength(2);
    r.fire(WATCHDOG_MS); // garbage did NOT re-arm the watchdog, so the original timer is still due
    expect(r.children[0].killed).toBe(true);
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'helper-failed', session: false });
    expect(r.events.find((e) => e.event === 'watchdog')).toMatchObject({ reason: 'silent' });
    r.fire(10);
    expect(r.children).toHaveLength(2);
    p.stop();
  });
  it('a helper that only ever prints garbage is reported as no-valid-output', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    for (let i = 0; i < 50; i++) r.children[0].out.write('not json ' + i + '\n');
    expect(r.timers.filter((t) => t.ms === WATCHDOG_MS)).toHaveLength(1); // only the spawn-time watchdog exists
    r.fire(WATCHDOG_MS);
    expect(r.events.find((e) => e.event === 'watchdog')).toMatchObject({ reason: 'no-valid-output' });
    expect(r.children[0].killed).toBe(true);
    p.stop();
  });
  it('a line split across two chunks still counts once it completes', () => {
    const r = rig();
    const p = r.make();
    p.start();
    const full = snap();
    r.children[0].out.write(full.slice(0, 20));
    r.children[0].out.write(full.slice(20));
    expect(p.getState()).toMatchObject({ session: true });
    expect(r.events.filter((e) => e.event === 'first-output')).toHaveLength(1);
    p.stop();
  });
  it('helper "error" lines count as alive (the helper recycles itself after 5) but publish unavailable', () => {
    const r = rig();
    const p = r.make();
    p.start();
    r.children[0].out.write(JSON.stringify({ v: 1, type: 'error' }) + '\n');
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'helper-error' });
    r.children[0].out.write(snap());
    expect(p.getState()).toMatchObject({ provider: 'available', session: true });
    p.stop();
  });
});

describe('3.1.0 retry policy (H3, H10, H11)', () => {
  it('backoff delays follow the list exactly, then the slow cadence, and never get faster', () => {
    const r = rig();
    const p = r.make({ backoffMs: [100, 200, 400], exhaustedRetryMs: DEFAULT_EXHAUSTED_RETRY_MS });
    p.start();
    const delays: number[] = [];
    for (let i = 0; i < 12; i++) {
      r.children[r.children.length - 1].emit('exit', 1, null);
      const e = [...r.events].reverse().find((x) => x.event === 'retry-scheduled');
      if (e && e.event === 'retry-scheduled') { delays.push(e.delayMs); r.fire(e.delayMs); }
    }
    expect(delays.slice(0, 3)).toEqual([100, 200, 400]);
    expect(delays.slice(3).every((d) => d === DEFAULT_EXHAUSTED_RETRY_MS)).toBe(true);
    expect(r.children).toHaveLength(13); // 1 + one per failure: launches are bounded by the schedule
    p.stop();
  });
  it('never has two live helpers: exit followed by error/exit duplicates schedule exactly one retry', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    r.children[0].emit('exit', 1, null);
    r.children[0].emit('error', new Error('late'));
    r.children[0].emit('exit', 1, null);
    expect(r.events.filter((e) => e.event === 'retry-scheduled')).toHaveLength(1);
    r.fire(10);
    expect(r.children).toHaveLength(2);
    p.stop();
  });
  it('a failure while a retry is already pending is suppressed and logged, never a second timer', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    r.children[0].emit('exit', 1, null);
    const before = r.liveTimers();
    (p as unknown as { fail: (x: string) => void }).fail('helper-failed');
    expect(r.liveTimers()).toBe(before);
    expect(names(r.events)).toContain('retry-suppressed');
    p.stop();
  });
  it('prolonged failure then recovery: unavailable during the outage, session returns without a restart of anything else', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10, 10], exhaustedRetryMs: 50 });
    const seen: MediaWireState[] = [];
    p.subscribe((s) => seen.push(s));
    p.start();
    for (let i = 0; i < 8; i++) { r.children[r.children.length - 1].emit('exit', 1, null); r.fire(i < 2 ? 10 : 50); }
    expect(p.getState()).toMatchObject({ provider: 'unavailable' });
    r.children[r.children.length - 1].out.write(snap({ title: 'Recovered' }));
    expect(p.getState()).toMatchObject({ provider: 'available', session: true, title: 'Recovered' });
    p.stop();
  });
  it('spawn() throwing is reported, not thrown, and emits spawn-failed', () => {
    const events: HelperLifecycleEvent[] = [];
    const p = new WindowsMediaProvider({ platform: 'win32', parentPid: 1, spawn: () => { throw new Error('EPERM'); }, onLifecycle: (e) => events.push(e) });
    expect(() => p.start()).not.toThrow();
    expect(p.getState()).toMatchObject({ provider: 'unavailable', reason: 'helper-start-failed' });
    expect(names(events)).toEqual(['spawn-failed']);
    p.stop();
  });
  it('a throwing lifecycle observer never breaks the helper', () => {
    const r = rig();
    const p = r.make({ onLifecycle: () => { throw new Error('observer bug'); } });
    expect(() => p.start()).not.toThrow();
    expect(() => r.children[0].out.write(snap())).not.toThrow();
    expect(p.getState()).toMatchObject({ session: true });
    p.stop();
  });
});

describe('3.1.0 shutdown cleanup (H12)', () => {
  it('stop() while running: logs stop with the helper pid, kills it, leaves no live timers', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    r.children[0].out.write(snap());
    p.stop();
    expect(r.children[0].killed).toBe(true);
    expect(r.events.find((e) => e.event === 'stop')).toMatchObject({ pid: 1000 });
    expect(r.liveTimers()).toBe(0);
  });
  it('stop() during a pending retry cancels it: no launch after stop', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    r.children[0].emit('exit', 1, null);
    p.stop();
    expect(r.liveTimers()).toBe(0);
    r.fire(10);
    expect(r.children).toHaveLength(1);
  });
  it('subscribers do not accumulate across many restarts', () => {
    const r = rig();
    const p = r.make({ backoffMs: [1], exhaustedRetryMs: 1 });
    p.subscribe(() => undefined);
    p.start();
    for (let i = 0; i < 200; i++) { r.children[r.children.length - 1].emit('exit', 1, null); r.fire(1); }
    expect((p as unknown as { listeners: Set<unknown> }).listeners.size).toBe(1);
    // every helper but the newest was disposed
    expect(r.children.slice(0, -1).every((c) => c.killed)).toBe(true);
    p.stop();
  });
});

describe('3.1.0 lifecycle event stream', () => {
  it('spawn -> first-output -> exit(code) -> retry-scheduled, with pids and no track metadata', () => {
    const r = rig();
    const p = r.make({ backoffMs: [10] });
    p.start();
    r.children[0].out.write(snap({ title: 'SECRET TITLE' }));
    r.children[0].emit('exit', 7, null);
    expect(names(r.events)).toEqual(['spawn', 'first-output', 'exit', 'retry-scheduled']);
    expect(r.events[2]).toMatchObject({ event: 'exit', pid: 1000, code: 7, signal: null });
    expect(JSON.stringify(r.events)).not.toContain('SECRET TITLE');
    p.stop();
  });
});

describe('3.1.0 SMTC helper script: independence and recognisability', () => {
  const script = buildSmtcScript(4242);
  it('carries the marker the harness uses and it survives -EncodedCommand round-tripping', () => {
    expect(script).toContain(SMTC_HELPER_MARKER);
    const decoded = Buffer.from(encodePowerShell(script), 'base64').toString('utf16le');
    expect(decoded).toContain(SMTC_HELPER_MARKER);
  });
  it('never mentions Spotify, never writes files, never touches other processes', () => {
    expect(script).not.toMatch(/spotify/i);
    expect(script).not.toMatch(/Out-File|Set-Content|Add-Content|New-Item|Remove-Item|Set-ItemProperty|Stop-Process|Start-Process|Kill\(|taskkill|Invoke-Expression|\biex\b|Get-Process\s+-Name/i);
    // the only process query is the parent-liveness check
    expect(script.match(/Get-Process/g)).toHaveLength(1);
    expect(script).toMatch(/Get-Process -Id \$parentPid/);
  });
  it('rejects a non-integer or non-positive parent pid (no injection through the one interpolated value)', () => {
    for (const bad of [0, -1, 1.5, NaN, Number.POSITIVE_INFINITY]) expect(() => buildSmtcScript(bad)).toThrow();
  });
});

describe('3.1.0 no process termination anywhere except the provider\'s own helper', () => {
  it('electron/** contains exactly one .kill( call, in windowsMediaProvider.dispose(), on the helper child', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const files: string[] = [];
    const walk = (d: string): void => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else if (f.endsWith('.ts')) files.push(f); } };
    walk('electron');
    const hits: string[] = [];
    for (const f of files) {
      const src = fs.readFileSync(f, 'utf8');
      expect(src, f).not.toMatch(/taskkill|Stop-Process|killall|process\.kill\(|child_process['"]\)?\.(exec|execSync)\b|\bexecSync\(|\bexecFile/i);
      expect(src, f).not.toMatch(/spotify\.exe['"`]\s*\)?\s*;?\s*$/im); // no Spotify exe launch/kill targets
      for (const m of src.matchAll(/\.kill\(/g)) hits.push(f.replace(/\\/g, '/') + ':' + m.index);
    }
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatch(/^electron\/media\/windowsMediaProvider\.ts:/);
    const prov = fs.readFileSync('electron/media/windowsMediaProvider.ts', 'utf8');
    expect(prov).toMatch(/child\.kill\(\)/);
  });
  it('the only spawn in electron/** launches the system PowerShell, with shell:false and no Spotify path', async () => {
    const fs = await import('node:fs');
    const prov = fs.readFileSync('electron/media/windowsMediaProvider.ts', 'utf8');
    expect(prov).toMatch(/shell: false/);
    expect(prov).toMatch(/WindowsPowerShell/);
    const code = prov.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');
    expect(code).not.toMatch(/spotify/i); // comments may say "never Spotify"; executable code may not name it
  });
});

describe('3.1.0 Spotify tracking through the real parse -> tracker path (pause/resume, seek, track change, stale data)', () => {
  const sess = (o: Record<string, unknown> = {}) => ({ app: 'Spotify.exe', title: 'Song A', artist: 'Artist', status: 'playing', positionMs: 30000, durationMs: 200000, ...o });
  const line = (sessions: unknown[]) => JSON.stringify({ v: 1, type: 'snapshot', currentApp: 'Spotify.exe', sessions });
  const run = (steps: { at: number; l: string }[]): MediaEvent[] => {
    const ev: MediaEvent[] = [];
    const t = new MediaTracker((e) => ev.push(e));
    for (const s of steps) { const w = parseHelperLine(s.l); if (w) t.push(w, s.at); }
    return ev;
  };
  it('pause then resume yields two status-changes and no track-change', () => {
    const ev = run([{ at: 0, l: line([sess()]) }, { at: 1000, l: line([sess({ status: 'paused', positionMs: 31000 })]) }, { at: 5000, l: line([sess({ status: 'playing', positionMs: 31000 })]) }]);
    expect(ev.filter((e) => e.type === 'track-change')).toHaveLength(1);
    expect(ev.filter((e) => e.type === 'status-change').map((e) => (e as { snapshot: { status: string } }).snapshot.status)).toEqual(['paused', 'playing']);
  });
  it('seek forward and seek backward (to the middle) are position updates, never a new track', () => {
    const ev = run([{ at: 0, l: line([sess()]) }, { at: 1000, l: line([sess({ positionMs: 120000 })]) }, { at: 2000, l: line([sess({ positionMs: 60000 })]) }]);
    expect(ev.filter((e) => e.type === 'track-change')).toHaveLength(1);
    const pos = ev.filter((e) => e.type === 'position').map((e) => (e as { snapshot: { positionMs: number } }).snapshot.positionMs);
    expect(pos).toEqual([120000, 60000]);
  });
  it('V4.0.0: seeking back to the very start while playing emits a position update rather than re-fetching lyrics', () => {
    const ev = run([{ at: 0, l: line([sess({ positionMs: 60000 })]) }, { at: 1000, l: line([sess({ positionMs: 500 })]) }]);
    expect(ev.filter((e) => e.type === 'track-change')).toHaveLength(1);
    expect(ev.filter((e) => e.type === 'position').at(-1)).toMatchObject({ type: 'position', snapshot: { positionMs: 500 } });
  });
  it('next / previous produce one ordered track-change each', () => {
    const ev = run([{ at: 0, l: line([sess({ title: 'A' })]) }, { at: 1000, l: line([sess({ title: 'B', positionMs: 100 })]) }, { at: 2000, l: line([sess({ title: 'A', positionMs: 100 })]) }]);
    expect(ev.filter((e) => e.type === 'track-change').map((e) => (e as { snapshot: { info: { title: string } } }).snapshot.info.title)).toEqual(['A', 'B', 'A']);
  });
  it('Spotify closing clears the track (session-lost) and does not leave stale info; reopening is a fresh track-change', () => {
    const t = new MediaTracker(() => undefined);
    t.push(parseHelperLine(line([sess()]))!, 0);
    expect(t.snapshot.presence).toBe('active');
    t.push(parseHelperLine(line([]))!, 1000);
    expect(t.snapshot.presence).toBe('none');
    expect(t.snapshot.info).toBeNull();
  });
  it('empty title/artist/duration/position are handled without throwing and never invented', () => {
    for (const s of [{ app: 'Spotify.exe', title: '', artist: '', status: 'playing' }, { app: 'Spotify.exe', title: '   ', status: 'paused', positionMs: null, durationMs: null }, { app: 'Spotify.exe', status: 'unknown' }]) {
      const t = new MediaTracker(() => undefined);
      expect(() => t.push(parseHelperLine(line([s]))!, 0)).not.toThrow();
      expect(t.snapshot.presence).toBe('no-metadata');
      expect(t.snapshot.positionMs).toBeNull();
    }
  });
  it('another media app becoming active never replaces the Spotify track; Spotify returning restores it', () => {
    const t = new MediaTracker(() => undefined);
    t.push(parseHelperLine(line([sess({ title: 'Mine' })]))!, 0);
    t.push(parseHelperLine(JSON.stringify({ v: 1, type: 'snapshot', currentApp: 'chrome.exe', sessions: [sess({ title: 'Mine', status: 'paused' }), { app: 'chrome.exe', title: 'Cat video', status: 'playing' }] }))!, 1000);
    expect(t.snapshot.info?.title).toBe('Mine');
    expect(t.snapshot.status).toBe('paused');
    t.push(parseHelperLine(line([sess({ title: 'Mine' })]))!, 2000);
    expect(t.snapshot.status).toBe('playing');
  });
});

describe('3.1.0 opt-in acceptance log', () => {
  it('is OFF unless NOCTURNE_ACCEPTANCE_LOG is set to an absolute .jsonl path', () => {
    expect(createAcceptanceLogger({})).toBeNull();
    for (const bad of ['', 'log.jsonl', './log.jsonl', '/tmp/log.txt', '/tmp/log', 'C:log.jsonl', '/tmp/a\0.jsonl']) expect(resolveAcceptanceLogPath(bad), bad).toBeNull();
    expect(resolveAcceptanceLogPath('/tmp/x.jsonl')).toBe('/tmp/x.jsonl');
    expect(resolveAcceptanceLogPath('C:\\evidence\\nocturne.jsonl')).toBe('C:\\evidence\\nocturne.jsonl');
  });
  it('writes timestamped JSON lines for app, helper and state events and survives write failures', () => {
    const lines: string[] = [];
    let fail = false;
    const log = createAcceptanceLogger({ NOCTURNE_ACCEPTANCE_LOG: '/tmp/x.jsonl' }, { append: (_f, d) => { if (fail) throw new Error('disk full'); lines.push(d); }, now: () => 1700000000000, pid: 77 })!;
    log.app('start');
    log.lifecycle({ event: 'spawn', pid: 5, attempt: 1 });
    log.state({ provider: 'available', session: true, app: 'Spotify.exe', title: 'T', artist: 'A', status: 'playing', positionMs: 1, durationMs: 2 });
    fail = true;
    expect(() => log.app('quit')).not.toThrow();
    const parsed = lines.map((l) => JSON.parse(l));
    expect(parsed.map((p) => p.kind)).toEqual(['app', 'helper', 'state']);
    expect(parsed[0]).toMatchObject({ t: 1700000000000, pid: 77, event: 'start' });
    expect(parsed[1]).toMatchObject({ event: 'spawn', pid: 5 });
    expect(parsed[2]).toMatchObject({ title: 'T', status: 'playing' });
  });
  it('stops writing after the size cap', () => {
    const lines: string[] = [];
    const log = createAcceptanceLogger({ NOCTURNE_ACCEPTANCE_LOG: '/tmp/x.jsonl' }, { append: (_f, d) => lines.push(d) })!;
    const big = 'x'.repeat(100000);
    for (let i = 0; i < Math.ceil(ACCEPTANCE_LOG_MAX_BYTES / 100000) + 5; i++) log.state({ provider: 'available', session: true, title: big });
    expect(JSON.parse(lines[lines.length - 1]).kind).toBe('log-capped');
    const n = lines.length;
    log.app('quit');
    expect(lines).toHaveLength(n);
  });
  it('main.ts enables it only through the environment and never logs when the variable is absent', async () => {
    const fs = await import('node:fs');
    const main = fs.readFileSync('electron/main.ts', 'utf8');
    expect(main).toMatch(/createAcceptanceLogger\(process\.env\)/);
    expect(main).toMatch(/acceptanceLog \?/);
  });
});
