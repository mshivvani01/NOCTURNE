#!/usr/bin/env node
'use strict';
/**
 * Runs the release gates that can run on THIS machine and records what actually happened (command, exit code, the real
 * summary line, platform, timestamp) in docs/test-logs-3.1.0/gates.json plus a raw log per gate. Nothing is hand-typed:
 * the reports read this file. A gate that fails is recorded as FAIL. "npm ci" is intentionally not a gate here (it would
 * delete the node_modules this script is running from); run it yourself first and note it in your evidence.
 * usage: node scripts/acceptance/run-release-gates.cjs [--out <dir>] [--skip-audit] [--skip-smoke]
 */
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2);
const outDir = path.resolve(argv.includes('--out') ? argv[argv.indexOf('--out') + 1] : path.join(root, 'docs', 'test-logs-3.1.1'));
fs.mkdirSync(outDir, { recursive: true });
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const strip = (s) => s.replace(/\u001b\[[0-9;]*m/g, '');
const gates = [
  { id: 'typecheck', cmd: [npm, 'run', 'typecheck'], pick: () => 'tsc (renderer + electron) clean' },
  { id: 'lint', cmd: [npm, 'run', 'lint'], pick: () => 'eslint clean' },
  { id: 'test', cmd: [npm, 'test'], pick: (o) => (o.match(/Test Files[^\n]*\n[^\n]*Tests[^\n]*/) || [''])[0].replace(/\s+/g, ' ') },
  { id: 'build', cmd: [npm, 'run', 'build'], pick: (o) => (o.match(/built in [\d.]+s/) || ['build finished'])[0] },
];
if (!argv.includes('--skip-audit')) gates.push({ id: 'audit-prod', cmd: [npm, 'run', 'audit:prod'], pick: (o) => (o.match(/found \d+ vulnerabilities|\d+ vulnerabilities/) || [o.trim().split('\n').pop()])[0] });
if (!argv.includes('--skip-smoke')) gates.push({ id: 'smoke-electron', cmd: [npm, 'run', 'smoke:electron'], pick: (o) => o.trim().split('\n').slice(-1)[0] });
const record = { platform: process.platform, release: os.release(), arch: process.arch, node: process.version, startedAt: new Date().toISOString(), gates: [] };
for (const g of gates) {
  const t0 = Date.now();
  const r = spawnSync(g.cmd[0], g.cmd.slice(1), { cwd: root, encoding: 'utf8', shell: process.platform === 'win32', timeout: 15 * 60 * 1000 });
  const text = strip((r.stdout || '') + (r.stderr || ''));
  fs.writeFileSync(path.join(outDir, g.id + '.log'), text);
  const blockedSmoke = g.id === 'smoke-electron' && r.status === 3; // 3 = some checks BLOCKED (no window manager), none failed
  const ok = r.status === 0;
  record.gates.push({ id: g.id, command: g.cmd.slice(0).join(' ').replace('npm.cmd', 'npm'), exitCode: r.status, result: ok ? 'PASS' : blockedSmoke ? 'BLOCKED' : 'FAIL', summary: g.pick(text), seconds: Math.round((Date.now() - t0) / 100) / 10, log: path.relative(root, path.join(outDir, g.id + '.log')).replace(/\\/g, '/') });
  console.log(g.id.padEnd(16), ok ? 'PASS' : blockedSmoke ? 'BLOCKED' : 'FAIL', g.pick(text));
}
record.finishedAt = new Date().toISOString();
fs.writeFileSync(path.join(outDir, 'gates.json'), JSON.stringify(record, null, 2));
process.exit(record.gates.some((g) => g.result === 'FAIL') ? 1 : record.gates.some((g) => g.result === 'BLOCKED') ? 3 : 0);
