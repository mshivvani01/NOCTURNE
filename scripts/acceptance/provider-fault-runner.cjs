#!/usr/bin/env node
'use strict';
/**
 * PROVIDER-LEVEL FAULT INJECTION on Windows. Runs the REAL compiled WindowsMediaProvider (dist-electron) with REAL
 * powershell.exe. Selected launches are replaced by deliberately faulty PowerShell commands (silent, crash, garbage,
 * missing executable, throw); every other launch runs the genuine NOCTURNE SMTC helper unchanged. This lets the
 * acceptance run exercise failure/recovery on a real Windows machine WITHOUT modifying Spotify, PowerShell, the registry
 * or any system file, and without adding a fault-injection hook to the shipped app.
 *
 * It is NOT the full Electron app: it proves the provider's process management and recovery against real Windows
 * processes. App-level scenarios (H01, H03, H10, H12, H13, P*) run the real app instead.
 *
 * usage: node provider-fault-runner.cjs --plan H02|H04|H05|H06|H11 --out <file.jsonl> [--exhausted-retry-ms 10000] [--max-seconds 240]
 *
 * TEST MODE (used only by the automated tests, never by Run-Acceptance.ps1): --self-test <pwsh-path> <fake-helper.cjs>
 * runs the same plans on a non-Windows machine with PowerShell 7 supplying the faults and the simulated helper standing
 * in for the real one. Every log line is then tagged mode:"SELF-TEST-SIMULATED" and is NOT Windows evidence.
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PLANS = {
  H02: ['silent', 'real'],
  H04: ['exit3', 'exit3', 'real'],
  H05: ['garbage', 'real'],
  H06: ['missing', 'throw', 'real'],
  H11: [...Array(12).fill('exit1'), 'real'],
};
const FAULT_CMD = {
  silent: 'Start-Sleep -Seconds 600',
  exit3: 'exit 3',
  exit1: 'exit 1',
  throw: "throw 'nocturne acceptance fault'",
  garbage: "while ($true) { 'not json'; Start-Sleep -Milliseconds 200 }",
};

function arg(name, dflt) { const i = process.argv.indexOf('--' + name); return i >= 0 ? process.argv[i + 1] : dflt; }

function main() {
  const plan = arg('plan');
  const out = arg('out');
  if (!PLANS[plan] || !out) { console.error('usage: --plan ' + Object.keys(PLANS).join('|') + ' --out <file.jsonl>'); process.exit(2); }
  const si = process.argv.indexOf('--self-test');
  const selfTest = si >= 0 ? { pwsh: process.argv[si + 1], fake: process.argv[si + 2] } : null;
  if (process.platform !== 'win32' && !selfTest) { console.error('provider-fault-runner is Windows-only: it needs real powershell.exe. Refusing to run elsewhere.'); process.exit(3); }
  const providerPath = path.resolve(__dirname, '..', '..', 'dist-electron', 'media', 'windowsMediaProvider.js');
  if (!fs.existsSync(providerPath)) { console.error('dist-electron is missing. Run "npm run build" first.'); process.exit(4); }
  const { WindowsMediaProvider } = require(providerPath);
  const exhaustedRetryMs = Number(arg('exhausted-retry-ms', '10000'));
  const maxMs = Number(arg('max-seconds', '240')) * 1000;
  const modes = PLANS[plan];
  const realIndex = modes.indexOf('real');
  const log = (o) => fs.appendFileSync(out, JSON.stringify({ t: Date.now(), ...(selfTest ? { mode: 'SELF-TEST-SIMULATED' } : {}), ...o }) + '\n', 'utf8');
  log({ kind: 'runner-start', pid: process.pid, plan, modes, exhaustedRetryMs });

  let launch = 0;
  const realSpawn = (c, a, o) => spawn(c, a, o);
  const spawnFn = (cmd, args, opts) => {
    const mode = modes[Math.min(launch++, modes.length - 1)];
    log({ kind: 'launch-plan', attempt: launch, mode });
    const psExe = selfTest ? selfTest.pwsh : cmd;
    if (mode === 'real') return selfTest ? realSpawn(process.execPath, [selfTest.fake, 'normal'], opts) : realSpawn(cmd, args, opts);
    if (mode === 'missing') return realSpawn('C:\\nocturne-acceptance-missing\\powershell.exe', ['-NoLogo'], opts);
    return realSpawn(psExe, ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', FAULT_CMD[mode]], opts);
  };
  let realFirstOutput = false;
  let statesAfterReal = 0;
  const provider = new WindowsMediaProvider({
    platform: 'win32', // real on Windows; in --self-test it only lets the provider launch on a non-Windows host
    spawn: spawnFn,
    exhaustedRetryMs,
    onLifecycle: (e) => {
      log({ kind: 'helper', ...e });
      if (e.event === 'first-output' && launch === realIndex + 1) realFirstOutput = true;
    },
  });
  provider.subscribe((s) => {
    log({ kind: 'state', provider: s.provider, reason: s.reason, session: s.session, app: s.app, title: s.title, status: s.status });
    if (realFirstOutput) statesAfterReal++;
  });
  const started = Date.now();
  provider.start();
  const done = (outcome) => {
    provider.stop();
    log({ kind: 'runner-stop-called', outcome });
    setTimeout(() => { log({ kind: 'runner-end', outcome, launches: launch, elapsedMs: Date.now() - started }); process.exit(outcome === 'recovered' ? 0 : 1); }, 3000);
  };
  const iv = setInterval(() => {
    if (realFirstOutput && statesAfterReal >= 1) { clearInterval(iv); setTimeout(() => done('recovered'), 4000); }
    else if (Date.now() - started > maxMs) { clearInterval(iv); done('timeout'); }
  }, 250);
}
main();
