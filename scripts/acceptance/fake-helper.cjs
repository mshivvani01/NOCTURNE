'use strict';
// SIMULATED media helper used ONLY by automated tests and by the provider-level fault-injection runner.
// It is a real OS process but it is NOT PowerShell and does NOT talk to Windows SMTC. Results that depend on it are
// "automated / simulated-helper" results and must never be reported as Windows or Spotify acceptance.
// usage: node fake-helper.cjs <mode> [parentPid]
const mode = process.argv[2] || 'normal';
const parentPid = Number(process.argv[3] || 0);
const snap = (n) =>
  JSON.stringify({ v: 1, type: 'snapshot', currentApp: 'Spotify.exe', sessions: [{ app: 'Spotify.exe', title: 'Song ' + n, artist: 'Artist', status: 'playing', positionMs: n * 1000, durationMs: 200000 }] });
let n = 0;
const out = (s) => process.stdout.write(s + '\n');
if (parentPid > 0) {
  // mirrors the PowerShell helper contract: leave when the parent is gone
  setInterval(() => {
    if (process.platform !== 'win32' && process.ppid !== parentPid) process.exit(0);
    try { process.kill(parentPid, 0); } catch { process.exit(0); }
  }, 200).unref?.();
}
switch (mode) {
  case 'normal': setInterval(() => out(snap(n++)), 50); break;
  case 'exit-now': process.exit(4); break;
  case 'crash': out(snap(0)); setTimeout(() => process.exit(3), 30); break;
  case 'garbage': setInterval(() => out('this is not json ' + n++), 50); break;
  case 'valid-then-garbage': out(snap(0)); setInterval(() => out('garbage ' + n++), 50); break;
  case 'valid-then-silent': out(snap(0)); setInterval(() => {}, 1000); break;
  case 'silent': setInterval(() => {}, 1000); break;
  case 'error-lines': setInterval(() => out(JSON.stringify({ v: 1, type: 'error' })), 50); break;
  case 'no-session': setInterval(() => out(JSON.stringify({ v: 1, type: 'snapshot', currentApp: null, sessions: [] })), 50); break;
  // 3.1.1: syntactically valid JSON that is NOT a valid helper message (wrong schema / version / shape)
  case 'wrong-schema': setInterval(() => { out(JSON.stringify({ v: 2, type: 'snapshot', sessions: [] })); out('[]'); out('null'); out('42'); out(JSON.stringify({ v: 1, type: 'nope' })); }, 50); break;
  // 3.1.1: one enormous line with no newline for a while, then newline-terminated garbage
  case 'huge-line': process.stdout.write('x'.repeat(2 * 1024 * 1024)); setInterval(() => out('y'.repeat(1024)), 50); break;
  default: process.exit(9);
}
