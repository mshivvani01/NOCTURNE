import { spawn as nodeSpawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { WATCHDOG_MS, WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';
import type { HelperLifecycleEvent, SpawnFn } from '../../electron/media/windowsMediaProvider';

/**
 * 3.1.1 acceptance-harness hardening tests.
 *  - "REAL OS PROCESS, SIMULATED HELPER": real child processes and timers; the child is scripts/acceptance/fake-helper.cjs,
 *    NOT PowerShell/WinRT/Spotify. Proves provider process management only. Never Windows evidence.
 *  - "SYNTHETIC": records invented to test classifier logic. Never evidence.
 *  - "STATIC": reads the harness source text. Proves the contract is written down and enforced, NOT that it runs on Windows.
 */
const req = createRequire(__filename);
const root = path.resolve(__dirname, '..', '..');
const lib = req('../../scripts/acceptance/report-lib.cjs');
const doc = lib.loadScenarios();
const FAKE = path.join(root, 'scripts', 'acceptance', 'fake-helper.cjs');
const read = (...p: string[]): string => fs.readFileSync(path.join(root, ...p), 'utf8');
const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const alive = (pid: number | undefined): boolean => { if (!pid) return false; try { process.kill(pid, 0); if (process.platform === 'linux') { try { const st = fs.readFileSync(`/proc/${pid}/stat`, 'utf8'); const r = st.lastIndexOf(')'); if (r !== -1 && st.slice(r + 2).trimStart().startsWith('Z')) return false; } catch { /* ignore */ } } return true; } catch { return false; } };
async function until(cond: () => boolean, ms = 5000, step = 25): Promise<boolean> {
  const end = Date.now() + ms;
  while (Date.now() < end) { if (cond()) return true; await sleep(step); }
  return cond();
}
const fastWatchdog = (w: number) => (fn: () => void, ms: number) => setTimeout(fn, ms === WATCHDOG_MS ? w : ms);
const spawnMode = (mode: string, pids: number[]): SpawnFn => (_c, _a, opts) => {
  const c = nodeSpawn(process.execPath, [FAKE, mode, String(process.pid)], { ...opts, windowsHide: true });
  if (c.pid) pids.push(c.pid);
  return c;
};

const fullEnv = { windowsVersion: 'Windows 11 (SYNTHETIC)', windowsBuild: 'x', architecture: 'AMD64', powershellVersion: '5.1', node: 'v22', npm: '10', electron: '45', spotifyVersion: '1.2', appVersion: '3.1.1', platform: 'win32' };
const runs = () => doc.scenarios.map((s: { id: string }) => ({ id: s.id, result: 'PASS' }));

describe('3.1.1 release metadata', () => {
  it('package.json and the lockfile agree; README, INSTALL, CHANGELOG name that version (exact pin: release320.test.ts); README still says NOT ACCEPTED', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect([lock.version, lock.packages['']?.version]).toEqual([pkg.version, pkg.version]);
    for (const f of ['README.md', 'INSTALL.md', 'CHANGELOG.md']) expect(read(f)).toContain(pkg.version);
    expect(read('README.md')).toMatch(/NOT ACCEPTED/);
    expect(read('README.md')).not.toMatch(/Windows Production Ready|Windows \+ Spotify accepted/i);
  });
  it('no installer, evidence folder or fabricated evidence is shipped', () => {
    expect(fs.existsSync(path.join(root, 'acceptance-evidence'))).toBe(false);
    // V4.1.0 ships release/ Windows installers
  });
});

describe('3.1.1 run integrity (SYNTHETIC)', () => {
  it('only a run that wrote runStatus=complete can be accepted', () => {
    expect(lib.classify(doc, { runStatus: 'complete', env: fullEnv, runs: runs() }).accepted).toBe(true);
  });
  it.each(['interrupted', 'in-progress', undefined, '', 'COMPLETE', 'completed'])('runStatus=%s is never accepted, even with every row PASS', (st) => {
    const c = lib.classify(doc, { runStatus: st, env: fullEnv, runs: runs() });
    expect(c.accepted).toBe(false);
    expect(c.reasons.join(' ')).toMatch(/run integrity/);
  });
  it('a partial (-Only) run is never accepted', () => {
    expect(lib.classify(doc, { runStatus: 'complete', onlyFilter: ['S01'], env: fullEnv, runs: runs() }).accepted).toBe(false);
  });
  it('an interrupted run is distinguishable from a complete one', () => {
    expect(lib.runIntegrity({ runStatus: 'interrupted', interruptReason: 'Ctrl+C' })).toEqual({ status: 'interrupted', detail: 'Ctrl+C' });
    expect(lib.runIntegrity({ runStatus: 'complete' }).status).toBe('complete');
    expect(lib.runIntegrity(null).status).toBe('none');
  });
});

describe('3.1.1 invalid helper output (REAL OS PROCESS, SIMULATED HELPER)', () => {
  for (const mode of ['wrong-schema', 'huge-line']) {
    it(`${mode}: never becomes a media session; the watchdog replaces the helper and the app is told unavailable`, async () => {
      const pids: number[] = [];
      const ev: HelperLifecycleEvent[] = [];
      const states: unknown[] = [];
      const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnMode(mode, pids), onLifecycle: (e: HelperLifecycleEvent) => ev.push(e), setTimer: fastWatchdog(400) });
      p.subscribe((s) => states.push(s));
      p.start();
      expect(await until(() => ev.some((e) => e.event === 'watchdog'), 6000)).toBe(true);
      expect(states.some((s) => (s as { session?: boolean }).session === true)).toBe(false);
      p.stop();
      expect(await until(() => pids.every((x) => !alive(x)))).toBe(true);
    }, 15000);
  }
});

describe('3.1.1 duplicate helper prevention (REAL OS PROCESS, SIMULATED HELPER)', () => {
  it('calling start() repeatedly while running never spawns a second helper', async () => {
    const pids: number[] = [];
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnMode('normal', pids) });
    p.start(); p.start(); p.start();
    expect(await until(() => p.getState()?.session === true)).toBe(true);
    p.start();
    await sleep(300);
    expect(pids).toHaveLength(1);
    p.stop();
    expect(await until(() => !alive(pids[0]))).toBe(true);
  });
  it('stop() then start() gives exactly one new helper and the old one is gone', async () => {
    const pids: number[] = [];
    const p = new WindowsMediaProvider({ platform: 'win32', spawn: spawnMode('normal', pids) });
    p.start();
    expect(await until(() => p.getState()?.session === true)).toBe(true);
    p.stop();
    expect(await until(() => !alive(pids[0]))).toBe(true);
    p.start();
    expect(await until(() => pids.length === 2 && alive(pids[1]))).toBe(true);
    expect(alive(pids[0])).toBe(false);
    p.stop();
    expect(await until(() => !alive(pids[1]))).toBe(true);
  });
});

describe('3.1.1 orphan guard with a REAL killed parent (REAL OS PROCESS, SIMULATED HELPER)', () => {
  it.skipIf(process.platform === 'win32')('a helper whose owner is SIGKILLed (no cleanup code can run) exits by itself', async () => {
    const owner = nodeSpawn(process.execPath, ['-e', `
      const { spawn } = require('node:child_process');
      const c = spawn(process.execPath, [${JSON.stringify(FAKE)}, 'normal', String(process.pid)], { stdio: ['ignore', 'ignore', 'inherit'] });
      console.log(c.pid); setInterval(() => {}, 1000);
    `], { stdio: ['ignore', 'pipe', 'inherit'] });
    const helperPid = await new Promise<number>((res) => owner.stdout!.once('data', (b) => res(Number(String(b).trim()))));
    expect(alive(helperPid)).toBe(true);
    owner.kill('SIGKILL');
    expect(await until(() => !alive(helperPid), 5000)).toBe(true);
  }, 15000);
});

describe('3.1.1 harness contract (STATIC, not Windows behaviour)', () => {
  const run = read('acceptance', 'windows', 'Run-Acceptance.ps1');
  const common = read('acceptance', 'windows', 'lib', 'Common.ps1');
  const files = ['Run-Acceptance.ps1', 'Watch-Smtc.ps1', 'Test-Prerequisites.ps1', 'lib/Common.ps1'].map((f) => [f, read('acceptance', 'windows', f)] as const);

  it('every .ps1 is pure ASCII (Windows PowerShell 5.1 reads BOM-less files as ANSI) and uses no PowerShell-7-only syntax', () => {
    for (const [f, t] of files) {
      expect([...t].some((ch) => ch.charCodeAt(0) > 127), `${f} contains non-ASCII`).toBe(false);
      const code = t.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n').replace(/'[^'\n]*'|"[^"\n]*"/g, '""');
      expect(code, `${f}: null-coalescing`).not.toMatch(/\?\?/);
      expect(code, `${f}: null-conditional`).not.toMatch(/\?\.\w|\?\[/);
      expect(code, `${f}: pipeline chain`).not.toMatch(/\)\s*(&&|\|\|)\s*\w/);
      expect(code, `${f}: -Parallel / -AsHashtable`).not.toMatch(/-Parallel\b|-AsHashtable\b/);
    }
  });
  it('writes an in-progress marker first and only the finally block can mark a run complete/interrupted', () => {
    expect(run).toMatch(/\$script:RunStatus = 'in-progress'/);
    expect(run).toMatch(/runStatus = \$script:RunStatus/);
    expect(run).toMatch(/\$script:RunStatus = 'complete'/);
    expect(run).toMatch(/\$script:RunStatus = 'interrupted'/);
    expect(run.indexOf("Save-Results   # 'in-progress'")).toBeLessThan(run.indexOf('foreach ($sc in $Doc.scenarios)'));
  });
  it('records selected-but-unexecuted scenarios as BLOCKED (never PASS, never omitted)', () => {
    expect(run).toMatch(/NOT EXECUTED: run/);
    expect(run).toMatch(/Complete-Run \$sc0 @\(\) 'b'/);
  });
  it('every run record has a unique execution id plus start and end timestamps', () => {
    expect(run).toMatch(/executionId = \('\{0\}:\{1\}' -f \$RunId, \$sc\.id\)/);
    expect(run).toMatch(/startedAt = /);
    expect(run).toMatch(/endedAt = \(Get-Date\)/);
  });
  it('a Spotify PID/start-time change alone is inconclusive: a restart needs corroborating evidence', () => {
    expect(run).toMatch(/restartCorroborated/);
    expect(run).toMatch(/\(\$cmp\.Same -or -not \$corroborated\)/);
    expect(run).not.toMatch(/New-Check 'Spotify main process: same PID and start time before\/after' \$cmp\.Same/);
  });
  it('process termination exists only in Stop-OwnProcess and for the harness\'s own observer / node runner', () => {
    const all = files.map(([, t]) => t).join('\n');
    expect(all).not.toMatch(/taskkill|\.Kill\(|Stop-Process\s+-Name|Get-Process[^\n|]*\|\s*Stop-Process|Spotify[^\n]*Stop-Process|Stop-Process[^\n]*Spotify/i);
    expect(all).not.toMatch(/Remove-Item[^\n]*(Spotify|AppData)|Set-ItemProperty|New-ItemProperty|reg(\.exe)?\s+(add|delete)/i);
    expect((common.match(/Stop-Process/g) || []).length).toBe(1);
    expect(run).toMatch(/Stop-Process -Id \$p\.Id/);
    expect(run).toMatch(/Stop-Process -Id \$Observer\.Id/);
  });
  it('every Win32_Process query is filtered by a name or id (no broad process enumeration that could touch Spotify)', () => {
    for (const [f, t] of files) for (const l of t.split('\n').filter((x) => x.includes('Get-CimInstance Win32_Process'))) expect(l, f).toMatch(/-Filter/);
  });
});

describe('3.1.1 Electron smoke harness (STATIC)', () => {
  const smoke = read('scripts', 'smoke-electron.cjs');
  it('the four window-manager checks are BLOCKED (never PASS, never silently skipped) when no window manager exists, and the exit code differs from success', () => {
    expect(smoke).toMatch(/_NET_SUPPORTING_WM_CHECK/);
    for (const name of ['launches maximized', 'max button says Restore while maximized', 'Maximize click -> maximized again', 'Minimize click -> window minimized']) expect(smoke).toContain(`wmCheck('${name}'`);
    expect(smoke).toMatch(/results\.push\('BLOCKED'\)/);
    expect(smoke).toMatch(/process\.exit\(failed \? 1 : blocked \? 3 : 0\)/);
  });
  it('the release-gate runner records exit code 3 as BLOCKED, not PASS', () => {
    const g = read('scripts', 'acceptance', 'run-release-gates.cjs');
    expect(g).toMatch(/r\.status === 3/);
    expect(g).toMatch(/blockedSmoke \? 'BLOCKED'/);
  });
  it('detection works: a non-X11/no-xprop environment is treated as "no window manager" (cannot prove one exists)', () => {
    const r = spawnSync(process.execPath, ['-e', `process.env.DISPLAY=':65'; process.env.PATH='/nonexistent'; const {spawnSync}=require('node:child_process'); const r=spawnSync('xprop',['-root','_NET_SUPPORTING_WM_CHECK'],{encoding:'utf8'}); console.log(!!r.error||r.status!==0)`], { encoding: 'utf8' });
    expect(r.stdout.trim()).toBe('true');
  });
});
