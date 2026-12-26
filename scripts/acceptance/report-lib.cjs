'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '..', '..');
const REQUIRED_ENV = ['windowsVersion', 'windowsBuild', 'architecture', 'powershellVersion', 'node', 'npm', 'electron', 'spotifyVersion', 'appVersion'];
const VALID = new Set(['PASS', 'FAIL', 'BLOCKED']);

function loadScenarios() { return JSON.parse(fs.readFileSync(path.join(ROOT, 'acceptance', 'windows', 'scenarios.json'), 'utf8')); }

/** The recorded result for a scenario, or BLOCKED when none exists. Anything that is not exactly PASS/FAIL/BLOCKED is BLOCKED. */
function resultFor(id, results) {
  const run = results && Array.isArray(results.runs) ? results.runs.find((r) => r.id === id) : null;
  if (!run || !VALID.has(run.result)) return { result: 'BLOCKED', run: null };
  return { result: run.result, run };
}

function envMissing(env) {
  if (!env || typeof env !== 'object') return REQUIRED_ENV.slice();
  const missing = REQUIRED_ENV.filter((k) => typeof env[k] !== 'string' || !env[k].trim());
  if (env.platform !== 'win32') missing.push('platform(win32)');
  return missing;
}

/**
 * The ONLY place that can say "accepted". Accepted requires: a complete Windows environment record AND every required
 * scenario recorded as PASS. Any FAIL or BLOCKED required scenario, or any missing environment field, means NOT accepted.
 * Optional scenarios never count towards acceptance but are always reported.
 */
function classify(scenariosDoc, results) {
  const counts = { PASS: 0, FAIL: 0, BLOCKED: 0 };
  const reasons = [];
  for (const s of scenariosDoc.scenarios) {
    const { result } = resultFor(s.id, results);
    counts[result]++;
    if (s.required && result !== 'PASS') reasons.push(`${s.id} (${s.title}) is ${result}`);
  }
  const missing = envMissing(results && results.env);
  if (missing.length) reasons.unshift('environment record incomplete: ' + missing.join(', '));
  // 3.1.1: an interrupted / in-progress / unknown-integrity run can never be accepted, even if every recorded row says PASS.
  const integrity = runIntegrity(results);
  if (integrity.status !== 'complete') reasons.unshift(`run integrity is "${integrity.status}" (${integrity.detail}); only a run that finished normally can be accepted`);
  return { accepted: reasons.length === 0, counts, reasons, envMissing: missing, runIntegrity: integrity };
}

/**
 * 3.1.1. 'complete' only when the harness wrote runStatus === 'complete' from its own finally block AFTER attempting every
 * selected scenario. Missing field (3.1.0-format or hand-made file) => 'unknown', never 'complete'.
 */
function runIntegrity(results) {
  if (!results || typeof results !== 'object') return { status: 'none', detail: 'no results.json' };
  const st = results.runStatus;
  if (st === 'complete') {
    if (results.onlyFilter && results.onlyFilter.length) return { status: 'partial', detail: 'harness was run with -Only ' + results.onlyFilter.join(',') };
    return { status: 'complete', detail: 'harness finished normally' };
  }
  if (st === 'interrupted' || st === 'in-progress') return { status: st, detail: results.interruptReason || (st === 'in-progress' ? 'results.json was last written mid-run' : 'harness stopped before finishing') };
  return { status: 'unknown', detail: 'results.json has no runStatus field' };
}
module.exports = { loadScenarios, resultFor, classify, runIntegrity, envMissing, REQUIRED_ENV, ROOT };
