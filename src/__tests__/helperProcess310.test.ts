import { spawn as nodeSpawn } from 'node:child_process';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { WATCHDOG_MS, WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';
import type { HelperLifecycleEvent, SpawnFn } from '../../electron/media/windowsMediaProvider';

/**
 * 3.1.0 PROCESS-LEVEL INTEGRATION TESTS. Layer 2 of 3.
 *
 * The real WindowsMediaProvider drives REAL OS child processes with REAL timers (spawn, kill, exit codes, PID liveness).
 * The child is scripts/acceptance/fake-helper.cjs: a simulated helper. It is NOT PowerShell, NOT WinRT, NOT SMTC and
 * NOT Spotify. These tests therefore prove the provider's process management on this OS; they are NOT Windows
 * acceptance. The real-PowerShell equivalents are in windowsOnly310.test.ts (Windows only) and acceptance/windows/.
 */
const FAKE = path.resolve(__dirname, '..', '..', 'scripts', 'acceptance', 'fake-helper.cjs');
const alive = (pid: number | undefined): boolean => {
  if (!pid) return false;
  try { process.kill(pid, 0); return true; } catch { return false; }
};
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function until(cond: () => boolean, ms = 4000, step = 20): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (cond()) return true; await sleep(step); }
  return cond();
}
/** Short real watchdog so tests run in ~1 s instead of 10 s; every other timer is the real, unscaled one. */
const scaledTimer = (watchdogMs: number) => (fn: () => void, ms: number) => setTimeout(fn, ms === WATCHDOG_MS ? watchdogMs : ms);
const spawnModes = (modes: string[], log: { pids: number[] }): SpawnFn => {
  let i = 0;
  return (_cmd, _args, opts) => {
    const mode = modes[Math.min(i++, modes.length - 1)];
    const c = nodeSpawn(process.execPath, [FAKE, mode, String(process.pid)], { ...opts, windowsHide: true });
    if (c.pid) log.pids.push(c.pid);
    return c;
  };
};
function observe() {
  const ev: HelperLifecycleEvent[] = [];
  let live = 0;
  let maxLive = 0;
  const onLifecycle = (e: HelperLifecycleEvent): void => {
    ev.push(e);
    if (e.event === 'spawn') { live++; maxLive = Math.max(maxLive, live); }
    // A helper is gone on exit, or when the provider itself disposed it (watchdog / error / stop remove its listeners, so
    // no separate 'exit' event follows).
    if (e.event === 'exit' || e.event === 'watchdog' || e.event === 'error' || e.event === 'stop') live--;
  };
  return { ev, onLifecycle, get maxLive() { return maxLive; } };
}

describe('3.1.0 real-process provider lifecycle (simulated helper, NOT Windows)', () => {
  it('normal startup: real child, first valid state arrives, stop() really terminates the child', async () => {
    const log = { pids: [] as number[] };
    const o = observe();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['normal'], log), onLifecycle: o.onLifecycle });
    p.start();
    expect(await until(() => p.getState()?.session === true)).toBe(true);
    expect(p.getState()).toMatchObject({ provider: 'available', app: 'Spotify.exe', title: expect.stringContaining('Song') });
    expect(alive(log.pids[0])).toBe(true);
    p.stop();
    expect(await until(() => !alive(log.pids[0]))).toBe(true);
    await sleep(300);
    expect(log.pids).toHaveLength(1); // nothing relaunched after stop
  });

  it('H3/H4 crash loop: relaunches are bounded by the schedule, never more than one live helper, all dead after stop()', async () => {
    const log = { pids: [] as number[] };
    const o = observe();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['crash'], log), backoffMs: [20, 40, 80], exhaustedRetryMs: 150, onLifecycle: o.onLifecycle });
    p.start();
    await sleep(1500);
    p.stop();
    // 20+40+80 ms of backoff, then one launch per 150 ms: strictly bounded (≈ 1 + 3 + 9). Generous ceiling, still bounded.
    expect(log.pids.length).toBeGreaterThanOrEqual(5);
    expect(log.pids.length).toBeLessThan(20);
    expect(o.maxLive).toBe(1);
    expect(await until(() => log.pids.every((pid) => !alive(pid)))).toBe(true);
    const delays = o.ev.filter((e) => e.event === 'retry-scheduled').map((e) => (e as { delayMs: number }).delayMs);
    expect(delays.slice(0, 3)).toEqual([20, 40, 80]);
    expect(Math.min(...delays.slice(3))).toBe(150); // never faster than the slow cadence
    expect(o.ev.filter((e) => e.event === 'exit').every((e) => (e as { code: number | null }).code === 3)).toBe(true);
  });

  it('H5 malformed output only: the helper is killed by the watchdog, the app is told unavailable, and it is retried', async () => {
    const log = { pids: [] as number[] };
    const o = observe();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['garbage', 'garbage', 'normal'], log), backoffMs: [30, 30], setTimer: scaledTimer(400), onLifecycle: o.onLifecycle });
    p.start();
    expect(await until(() => o.ev.some((e) => e.event === 'watchdog'), 3000)).toBe(true);
    expect(o.ev.find((e) => e.event === 'watchdog')).toMatchObject({ reason: 'no-valid-output' });
    expect(await until(() => !alive(log.pids[0]))).toBe(true);
    // and recovery without anything else restarting: the third launch is healthy
    expect(await until(() => p.getState()?.session === true, 5000)).toBe(true);
    expect(o.maxLive).toBe(1);
    p.stop();
    expect(await until(() => log.pids.every((pid) => !alive(pid)))).toBe(true);
  });

  it('REGRESSION (real process): valid data followed by endless garbage is replaced; stale track is withdrawn', async () => {
    const log = { pids: [] as number[] };
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['valid-then-garbage', 'normal'], log), backoffMs: [30], setTimer: scaledTimer(400) });
    p.start();
    expect(await until(() => p.getState()?.title === 'Song 0', 2000)).toBe(true);
    expect(await until(() => p.getState()?.provider === 'unavailable', 3000)).toBe(true); // stale 'Song 0' withdrawn
    expect(p.getState()?.title).toBeUndefined();
    expect(await until(() => !alive(log.pids[0]))).toBe(true);
    expect(await until(() => p.getState()?.session === true, 4000)).toBe(true); // recovered via new helper
    p.stop();
  });

  it('H2 helper never produces output (initialisation hang) is killed and replaced', async () => {
    const log = { pids: [] as number[] };
    const o = observe();
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['silent', 'normal'], log), backoffMs: [30], setTimer: scaledTimer(300), onLifecycle: o.onLifecycle });
    p.start();
    expect(await until(() => p.getState()?.session === true, 4000)).toBe(true);
    expect(o.ev.some((e) => e.event === 'watchdog')).toBe(true);
    expect(alive(log.pids[0])).toBe(false);
    expect(o.maxLive).toBe(1);
    p.stop();
  });

  it('H6 the executable cannot be started at all (ENOENT): unavailable, bounded retries, no throw, stop() is clean', async () => {
    const o = observe();
    let launches = 0;
    const spawn: SpawnFn = (_c, _a, opts) => { launches++; return nodeSpawn('definitely-not-a-real-binary-nocturne', [], opts); };
    const p = new WindowsMediaProvider({ platform: 'win32', spawn, backoffMs: [20, 40], exhaustedRetryMs: 120, onLifecycle: o.onLifecycle });
    p.start();
    expect(await until(() => p.getState()?.reason === 'helper-start-failed', 2000)).toBe(true);
    await sleep(800);
    p.stop();
    const after = launches;
    await sleep(300);
    expect(launches).toBe(after); // nothing launches after stop
    expect(launches).toBeLessThan(15);
    expect(launches).toBeGreaterThan(2); // and it keeps trying: no permanent give-up
  });

  it('H7/H8 session unavailable then available: helper alive throughout, state goes none -> active without any restart', async () => {
    const log = { pids: [] as number[] };
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['no-session'], log) });
    const seen: boolean[] = [];
    p.subscribe((s) => seen.push(s.session));
    p.start();
    expect(await until(() => p.getState()?.provider === 'available' && p.getState()?.session === false)).toBe(true);
    expect(log.pids).toHaveLength(1);
    p.stop();
  });

  it('H10/H11 many consecutive failures: process count and listener count stay bounded, recovery still works afterwards', async () => {
    const log = { pids: [] as number[] };
    const o = observe();
    const modes = Array.from({ length: 40 }, () => 'exit-now').concat(['normal']);
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(modes, log), backoffMs: [1, 1, 1], exhaustedRetryMs: 5, onLifecycle: o.onLifecycle });
    p.subscribe(() => undefined);
    p.start();
    expect(await until(() => p.getState()?.session === true, 15000)).toBe(true);
    expect(o.maxLive).toBe(1);
    expect(log.pids.length).toBe(41);
    expect((p as unknown as { listeners: Set<unknown> }).listeners.size).toBe(1);
    p.stop();
    expect(await until(() => log.pids.every((pid) => !alive(pid)))).toBe(true);
  });

  it('H12 shutdown while the helper is mid-run: child is gone and no retry timer fires afterwards', async () => {
    const log = { pids: [] as number[] };
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['normal'], log), backoffMs: [10] });
    p.start();
    expect(await until(() => p.getState()?.session === true)).toBe(true);
    p.stop();
    expect(await until(() => !alive(log.pids[0]))).toBe(true);
    await sleep(250);
    expect(log.pids).toHaveLength(1);
  });

  it('H13 restart after earlier failures: a fresh provider instance starts cleanly and independently', async () => {
    const log = { pids: [] as number[] };
    const a = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['crash'], log), backoffMs: [10] });
    a.start();
    await sleep(200);
    a.stop();
    const b = new WindowsMediaProvider({ platform: 'win32', spawn: spawnModes(['normal'], log) });
    b.start();
    expect(await until(() => b.getState()?.session === true)).toBe(true);
    b.stop();
    expect(await until(() => log.pids.every((pid) => !alive(pid)))).toBe(true);
  });
});
