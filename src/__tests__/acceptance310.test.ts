import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { SPOTIFY_APP_PATTERN } from '../../electron/media/mediaProtocol';
import { buildSmtcScript, encodePowerShell } from '../../electron/media/smtcScript';

/**
 * 3.1.0 tests for the acceptance machinery itself (classifier, correlation, derivation, report generator, PowerShell
 * harness scripts). All data below marked SYNTHETIC exists only to test the logic; it is never evidence.
 */
const req = createRequire(__filename);
const root = path.resolve(__dirname, '..', '..');
const lib = req('../../scripts/acceptance/report-lib.cjs');
const { correlate } = req('../../scripts/acceptance/correlate-latency.cjs');
const { deriveResults } = req('../../scripts/acceptance/derive.cjs');
const { build } = req('../../scripts/acceptance/build-reports.cjs');
const { SPOTIFY_APP_PATTERN: HARNESS_PATTERN } = req('../../scripts/acceptance/spotify-pattern.cjs');
const doc = lib.loadScenarios();

const fullEnv = { windowsVersion: 'Windows 11 (SYNTHETIC)', windowsBuild: 'x', architecture: 'AMD64', powershellVersion: '5.1', node: 'v22', npm: '10', electron: '45', spotifyVersion: '1.2', appVersion: '3.1.0', platform: 'win32' };
const allPass = (over: Record<string, string> = {}) => ({ runStatus: 'complete', env: fullEnv, runs: doc.scenarios.map((s: { id: string }) => ({ id: s.id, result: over[s.id] ?? 'PASS' })) });

describe('scenario catalogue', () => {
  it('has every scenario the brief requires, with unique ids and the required fields', () => {
    const ids: string[] = doc.scenarios.map((s: { id: string }) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    const need = [...Array.from({ length: 15 }, (_, i) => 'S' + String(i + 1).padStart(2, '0')), ...Array.from({ length: 13 }, (_, i) => 'H' + String(i + 1).padStart(2, '0')), 'PA', 'PB', 'PC', 'PD', 'PE', 'PF'];
    for (const n of need) expect(ids, n).toContain(n);
    for (const s of doc.scenarios) for (const k of ['id', 'group', 'title', 'preconditions', 'steps', 'expected', 'method']) expect(s[k], s.id + '.' + k).toBeTruthy();
  });
});

describe('acceptance classifier (the only thing that may say "accepted")', () => {
  it('no results at all -> NOT accepted, everything BLOCKED', () => {
    const c = lib.classify(doc, null);
    expect(c.accepted).toBe(false);
    expect(c.counts.PASS).toBe(0);
    expect(c.counts.BLOCKED).toBe(doc.scenarios.length);
  });
  it('all required PASS + complete Windows environment -> accepted (synthetic)', () => {
    expect(lib.classify(doc, allPass()).accepted).toBe(true);
  });
  it('a single FAIL or BLOCKED required scenario -> NOT accepted', () => {
    expect(lib.classify(doc, allPass({ PB: 'FAIL' })).accepted).toBe(false);
    expect(lib.classify(doc, allPass({ S08: 'BLOCKED' })).accepted).toBe(false);
  });
  it('optional scenarios do not gate acceptance but a required one still does', () => {
    expect(lib.classify(doc, allPass({ H07: 'BLOCKED', D02: 'BLOCKED', D03: 'BLOCKED' })).accepted).toBe(true);
  });
  it('incomplete environment or non-Windows platform -> NOT accepted even if everything passes', () => {
    for (const k of lib.REQUIRED_ENV) { const r = allPass(); (r.env as Record<string, string>)[k] = ''; expect(lib.classify(doc, r).accepted, k).toBe(false); }
    const r = allPass(); (r.env as Record<string, string>).platform = 'linux'; expect(lib.classify(doc, r).accepted).toBe(false);
  });
  it('unknown / sneaky result strings count as BLOCKED, never PASS', () => {
    for (const bad of ['pass', 'PASSED', 'ok', '', 'PASS ', null]) {
      const r = { env: fullEnv, runs: [{ id: 'S01', result: bad }] };
      expect(lib.resultFor('S01', r).result, String(bad)).toBe('BLOCKED');
    }
  });
});

describe('latency correlation (SYNTHETIC records)', () => {
  const sp = (title: string, status: string) => ({ title, status, app: 'Spotify.exe' });
  const st = (t: number, o: Record<string, unknown>) => ({ kind: 'state', t, provider: 'available', ...o });
  it('measures publish-minus-observer, requires a transition, and reports unmatched events', () => {
    const watcher = [
      { kind: 'change', type: 'session-appear', t: 1000, to: 'A|x|playing', spotify: sp('A', 'playing') },
      { kind: 'change', type: 'track', t: 5000, to: 'B|x|playing', spotify: sp('B', 'playing') },
      { kind: 'change', type: 'status', t: 9000, to: 'B|x|paused', spotify: sp('B', 'paused') },
      { kind: 'change', type: 'session-lost', t: 20000, to: 'none' },
    ];
    const noc = [
      st(1700, { session: true, app: 'Spotify.exe', title: 'A', status: 'playing' }),
      st(5900, { session: true, app: 'Spotify.exe', title: 'B', status: 'playing' }),
      // no 'paused' state ever published -> unmatched
      st(21200, { session: false }),
    ];
    const r = correlate(noc, watcher, 3000);
    expect(r.rows.map((x: { latencyMs: number | null }) => x.latencyMs)).toEqual([700, 900, null, 1200]);
    expect(r.summary).toMatchObject({ events: 4, matched: 3, unmatched: 1, withinBudget: false });
  });
  it('an older identical state is not mistaken for the detection', () => {
    const watcher = [{ kind: 'change', type: 'status', t: 10000, to: 'B|x|paused', spotify: sp('B', 'paused') }];
    const noc = [st(9000, { session: true, app: 'Spotify.exe', title: 'B', status: 'paused' }), st(9500, { session: true, app: 'Spotify.exe', title: 'B', status: 'paused' })];
    expect(correlate(noc, watcher, 3000).rows[0].matched).toBe(false);
  });
  it('no events in -> no statistics out (nothing invented)', () => {
    const r = correlate([], [], 3000);
    expect(r.summary).toMatchObject({ events: 0, medianMs: null, p95Ms: null, withinBudget: false });
  });
});

describe('derived scenarios stay BLOCKED without observations (SYNTHETIC)', () => {
  const none = deriveResults({ nocturne: [], watcher: [], latency: { rows: [] }, runs: [], budgetMs: 3000 });
  it('empty logs -> every derived scenario BLOCKED', () => {
    expect(none.map((d: { result: string }) => d.result)).toEqual(['BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED', 'BLOCKED']);
  });
  it('a non-Spotify session shown by NOCTURNE fails D01', () => {
    const d = deriveResults({ nocturne: [{ kind: 'state', t: 1, session: true, app: 'chrome.exe', title: 'x' }], watcher: [], latency: { rows: [] }, runs: [], budgetMs: 3000 });
    expect(d.find((x: { id: string }) => x.id === 'D01').result).toBe('FAIL');
  });
  it('D01 is BLOCKED (not PASS) if no other app was ever playing', () => {
    const d = deriveResults({ nocturne: [{ kind: 'state', t: 1, session: true, app: 'Spotify.exe', title: 'x' }], watcher: [{ kind: 'sample', sessions: [{ app: 'Spotify.exe', status: 'playing' }] }], latency: { rows: [] }, runs: [], budgetMs: 3000 });
    expect(d.find((x: { id: string }) => x.id === 'D01').result).toBe('BLOCKED');
  });
  it('H08 fails when the helper failed between S12 and S13', () => {
    const runs = [{ id: 'S12', result: 'PASS', startedAtMs: 10, endedAtMs: 20 }, { id: 'S13', result: 'PASS', startedAtMs: 21, endedAtMs: 30 }];
    const d = deriveResults({ nocturne: [{ kind: 'helper', event: 'exit', t: 25 }], watcher: [], latency: { rows: [] }, runs, budgetMs: 3000 });
    expect(d.find((x: { id: string }) => x.id === 'H08').result).toBe('FAIL');
  });
});

describe('report generator', () => {
  const { files, classification } = build(null);
  it('without evidence: six reports, NOT ACCEPTED, every scenario BLOCKED, no PASS anywhere', () => {
    expect(Object.keys(files).sort()).toEqual(['FINAL-ACCEPTANCE-REPORT-3.1.1.md', 'HELPER-RECOVERY-ACCEPTANCE-3.1.1.md', 'PROCESS-INDEPENDENCE-ACCEPTANCE-3.1.1.md', 'SPOTIFY-DETECTION-ACCEPTANCE-3.1.1.md', 'WINDOWS-SMTC-ACCEPTANCE-3.1.1.md', 'WINDOWS-TEST-EVIDENCE-3.1.1.md']);
    expect(classification.accepted).toBe(false);
    for (const [n, t] of Object.entries(files) as [string, string][]) {
      expect(t, n).not.toMatch(/\*\*PASS\*\*/);
      expect(t, n).toContain('NOT RECORDED');
    }
    expect(files['FINAL-ACCEPTANCE-REPORT-3.1.1.md']).toContain('Verdict: NOT ACCEPTED');
  });
  it('every scenario section carries the fields the brief requires', () => {
    const t = files['WINDOWS-SMTC-ACCEPTANCE-3.1.1.md'] as string;
    for (const f of ['Test ID', 'Environment', 'Preconditions', 'Test steps', 'Expected outcome', 'Actual outcome', 'Evidence location', 'Result', 'Known limitations']) expect(t).toContain(f);
    expect((t.match(/\*\*Result:\*\* \*\*BLOCKED\*\*/g) || []).length).toBe(15);
  });
  it('environment table lists every field the brief requires', () => {
    for (const f of ['Windows version', 'Windows build', 'Windows architecture', 'PowerShell version', 'Node.js version', 'npm version', 'Electron version', 'Spotify Desktop version', 'NOCTURNE build version']) expect(files['WINDOWS-SMTC-ACCEPTANCE-3.1.1.md']).toContain(f);
  });
  it('SHIPPED docs: may only contain PASS results if an evidence folder is shipped with them', () => {
    const hasEvidence = fs.existsSync(path.join(root, 'acceptance-evidence'));
    for (const n of Object.keys(files)) {
      const f = path.join(root, 'docs', n);
      expect(fs.existsSync(f), n).toBe(true);
      const t = fs.readFileSync(f, 'utf8');
      if (!hasEvidence) { expect(t, n).not.toMatch(/\*\*PASS\*\*/); expect(t, n).not.toMatch(/Verdict: ACCEPTED/); }
    }
  });
});

describe('harness static safety scan', () => {
  const psFiles = ['acceptance/windows/Run-Acceptance.ps1', 'acceptance/windows/Watch-Smtc.ps1', 'acceptance/windows/Test-Prerequisites.ps1', 'acceptance/windows/lib/Common.ps1'];
  const src = (f: string): string => fs.readFileSync(path.join(root, f), 'utf8');
  it('Spotify is never a target of Stop-Process / Kill / taskkill, and nothing is written to registry or system', () => {
    for (const f of psFiles) {
      const t = src(f).replace(/<#[\s\S]*?#>/g, '').replace(/^\s*#.*$/gm, '');
      expect(t, f).not.toMatch(/taskkill|\.Kill\(|Stop-Service|Remove-Item\s+(?!Env:)|New-ItemProperty|Set-ItemProperty|Remove-ItemProperty|reg\s+(add|delete)|Invoke-WebRequest|Invoke-RestMethod|Set-ExecutionPolicy|Set-Content\s+-Path\s+\$env:APPDATA|Install-/i);
      for (const line of t.split('\n')) if (/Stop-Process/.test(line)) expect(line, f + ': ' + line.trim()).not.toMatch(/spotify/i);
    }
  });
  it('the only Stop-Process callers are Stop-OwnProcess and the harness\'s own observer/runner handles', () => {
    const calls: string[] = [];
    for (const f of psFiles) src(f).split('\n').forEach((l, i) => { if (/Stop-Process/.test(l) && !/^\s*#/.test(l) && !/'Stop-Process/.test(l)) calls.push(f + ':' + (i + 1) + ' ' + l.trim()); });
    expect(calls).toHaveLength(3);
    expect(calls.filter((c) => c.startsWith('acceptance/windows/lib/Common.ps1')).length).toBe(1);
    expect(calls.filter((c) => /\$Observer\.Id|\$p\.Id/.test(c)).length).toBe(2);
  });
  it('the harness refuses to run on non-Windows', () => {
    expect(src('acceptance/windows/Run-Acceptance.ps1')).toMatch(/Windows_NT/);
    if (process.platform !== 'win32') {
      const r = spawnSync(process.execPath, [path.join(root, 'scripts/acceptance/provider-fault-runner.cjs'), '--plan', 'H02', '--out', path.join(root, 'nope.jsonl')], { encoding: 'utf8' });
      expect(r.status).toBe(3);
      expect(fs.existsSync(path.join(root, 'nope.jsonl'))).toBe(false);
    }
  });
  it('the harness Spotify pattern is identical to the shipped one', () => {
    expect(HARNESS_PATTERN.source).toBe(SPOTIFY_APP_PATTERN.source);
    expect(HARNESS_PATTERN.flags).toBe(SPOTIFY_APP_PATTERN.flags);
    expect(src('acceptance/windows/lib/Common.ps1')).toContain(`'${SPOTIFY_APP_PATTERN.source.replace(/\\\\/g, '\\\\')}'`.replace('[\\\\!._-]', '[\\\\!._-]'));
  });
});

const pwsh = process.env.NOCTURNE_PWSH || (spawnSync('pwsh', ['-NoProfile', '-Command', '1'], { encoding: 'utf8' }).status === 0 ? 'pwsh' : '');
const run = (script: string) => spawnSync(pwsh, ['-NoProfile', '-NonInteractive', '-Command', script], { encoding: 'utf8', env: { ...process.env, DOTNET_SYSTEM_GLOBALIZATION_INVARIANT: '1' } });
describe.skipIf(!pwsh)('PowerShell harness scripts (needs pwsh; syntax + pure functions only, NOT Windows behaviour)', () => {
  it('every .ps1 parses without errors', () => {
    for (const f of ['Run-Acceptance.ps1', 'Watch-Smtc.ps1', 'Test-Prerequisites.ps1', 'lib/Common.ps1']) {
      const p = path.join(root, 'acceptance/windows', f).replace(/\\/g, '/');
      const r = run(`$e=$null;$t=$null;[void][System.Management.Automation.Language.Parser]::ParseFile('${p}',[ref]$t,[ref]$e); if($e.Count){ $e | ForEach-Object { $_.Message }; exit 1 }`);
      expect(r.status, f + '\n' + r.stdout + r.stderr).toBe(0);
    }
  });
  it('recognises NOCTURNE\'s real -EncodedCommand helper line and rejects other PowerShell', () => {
    const enc = encodePowerShell(buildSmtcScript(4242));
    const other = Buffer.from("Write-Host 'hello'", 'utf16le').toString('base64');
    const common = path.join(root, 'acceptance/windows/lib/Common.ps1').replace(/\\/g, '/');
    const r = run(`. '${common}'; (Test-IsHelperCommandLine 'powershell.exe -NoLogo -NoProfile -NonInteractive -EncodedCommand ${enc}'); (Test-IsHelperCommandLine 'powershell.exe -EncodedCommand ${other}'); (Test-IsHelperCommandLine 'powershell.exe -File x.ps1'); (Test-IsHelperCommandLine '')`);
    expect(r.stdout.trim().split(/\r?\n/)).toEqual(['True', 'False', 'False', 'False']);
  });
  it.skipIf(process.platform !== 'linux')('Stop-OwnProcess REFUSES a process named spotify and a non-NOCTURNE process', async () => {
    const common = path.join(root, 'acceptance/windows/lib/Common.ps1').replace(/\\/g, '/');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'noc-'));
    const fake = path.join(tmp, 'spotify');
    fs.copyFileSync('/bin/sleep', fake); fs.chmodSync(fake, 0o755);
    const child = spawn(fake, ['30'], { stdio: 'ignore' });
    await new Promise<void>((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); });
    const pid = child.pid!;
    try {
      const r = run(`. '${common}'; try { Stop-OwnProcess -ProcessId ${pid} -Kind nocturne-main -ProcessName NOCTURNE -Reason t; 'NOT-REFUSED' } catch { $_.Exception.Message }`);
      expect(r.stdout).toMatch(/REFUSED: pid \d+ is Spotify/);
      expect(() => process.kill(pid, 0)).not.toThrow(); // still alive
      const r2 = run(`. '${common}'; try { Stop-OwnProcess -ProcessId $PID -Kind nocturne-main -ProcessName NOCTURNE -Reason t; 'NOT-REFUSED' } catch { $_.Exception.Message }`);
      expect(r2.stdout).toMatch(/REFUSED/);
    } finally { child.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
  }, 10000);
  it('Compare-SpotifyIdentity reports PID/start-time differences', () => {
    const common = path.join(root, 'acceptance/windows/lib/Common.ps1').replace(/\\/g, '/');
    const r = run(`. '${common}'; $a=@([pscustomobject]@{Pid=1;Started='t1'}); $b=@([pscustomobject]@{Pid=1;Started='t1'}); $c=@([pscustomobject]@{Pid=2;Started='t2'}); (Compare-SpotifyIdentity $a $b).Same; (Compare-SpotifyIdentity $a $c).Same`);
    expect(r.stdout.trim().split(/\r?\n/)).toEqual(['True', 'False']);
  });
});
