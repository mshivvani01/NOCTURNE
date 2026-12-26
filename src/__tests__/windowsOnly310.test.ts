import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';
import type { HelperLifecycleEvent } from '../../electron/media/windowsMediaProvider';

/**
 * 3.1.0 WINDOWS INTEGRATION TESTS. Layer 2b of 3.
 *
 * These run the REAL provider with the REAL PowerShell/WinRT helper, but need NO Spotify and make no claim about Spotify:
 * they prove that on a real Windows machine the helper starts, speaks the wire protocol, and is cleaned up.
 * On any other OS the whole suite is SKIPPED (Vitest reports "skipped"; it is not counted as a pass for Windows).
 * Run on Windows with:  npm run test:windows
 */
const onWindows = process.platform === 'win32';
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
async function until(cond: () => boolean, ms: number): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (cond()) return true; await sleep(100); }
  return cond();
}
/** PIDs of NOCTURNE helper processes, via the harness's own tested Get-HelperProcesses (single definition of "a helper"). Read-only. */
const COMMON = path.resolve('acceptance/windows/lib/Common.ps1');
function helperPids(): number[] {
  const out = execFileSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', `. '${COMMON}'; Get-HelperProcesses | ForEach-Object { $_.Pid }`], { encoding: 'utf8', windowsHide: true });
  return out.split(/\r?\n/).map((l) => Number(l.trim())).filter((n) => Number.isInteger(n) && n > 0);
}

describe.skipIf(!onWindows)('3.1.0 real PowerShell/WinRT helper on Windows (no Spotify required)', () => {
  it('starts, emits a valid snapshot within 30 s, runs exactly one helper, and leaves none after stop()', async () => {
    const events: HelperLifecycleEvent[] = [];
    const p = new WindowsMediaProvider({ onLifecycle: (e) => events.push(e) });
    const before = new Set(helperPids());
    p.start();
    const gotState = await until(() => p.getState()?.provider === 'available', 30000);
    expect(gotState, JSON.stringify(events)).toBe(true);
    const mine = helperPids().filter((pid) => !before.has(pid));
    expect(mine).toHaveLength(1);
    const first = events.find((e) => e.event === 'first-output') as { sinceSpawnMs: number } | undefined;
    expect(first).toBeDefined();
    p.stop();
    expect(await until(() => helperPids().filter((pid) => !before.has(pid)).length === 0, 10000)).toBe(true);
  }, 60000);

  it('the helper exits by itself when its parent process disappears (orphan guard)', async () => {
    // Parent = a short-lived node process that starts the provider and is then force-killed.
    const { spawn } = await import('node:child_process');
    const code = `const {WindowsMediaProvider}=require(${JSON.stringify(path.resolve('dist-electron/media/windowsMediaProvider.js'))});const p=new WindowsMediaProvider();p.start();setInterval(()=>{},1000);`;
    const before = new Set(helperPids());
    const parent = spawn(process.execPath, ['-e', code], { stdio: 'ignore', windowsHide: true });
    expect(await until(() => helperPids().some((pid) => !before.has(pid)), 30000)).toBe(true);
    parent.kill('SIGKILL'); // force-terminate the parent: the helper must notice and exit
    expect(await until(() => helperPids().every((pid) => before.has(pid)), 20000)).toBe(true);
  }, 90000);
});
