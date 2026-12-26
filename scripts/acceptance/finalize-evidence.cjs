#!/usr/bin/env node
'use strict';
/**
 * After a harness run: correlates latency, evaluates the derived scenarios (D01-D05, H08) from the raw logs, merges
 * them into results.json. Re-runnable and idempotent. Refuses to run on an evidence folder without results.json.
 * usage: node scripts/acceptance/finalize-evidence.cjs <evidence-dir>
 */
const fs = require('node:fs');
const path = require('node:path');
const { readJsonl } = require('./jsonl.cjs');
const { correlate } = require('./correlate-latency.cjs');
const { deriveResults } = require('./derive.cjs');
const { loadScenarios } = require('./report-lib.cjs');

function finalize(dir) {
  const resFile = path.join(dir, 'results.json');
  if (!fs.existsSync(resFile)) throw new Error('results.json not found in ' + dir);
  const results = JSON.parse(fs.readFileSync(resFile, 'utf8'));
  const doc = loadScenarios();
  const noc = readJsonl(path.join(dir, 'logs', 'nocturne.jsonl')).records;
  const watch = readJsonl(path.join(dir, 'logs', 'smtc-observer.jsonl')).records;
  const latency = correlate(noc, watch, doc.latencyBudgetMs);
  fs.writeFileSync(path.join(dir, 'latency.json'), JSON.stringify(latency, null, 2));
  const derived = deriveResults({ nocturne: noc, watcher: watch, latency, runs: results.runs || [], budgetMs: doc.latencyBudgetMs });
  const byId = new Map((results.runs || []).map((r) => [r.id, r]));
  for (const d of derived) {
    const meta = doc.scenarios.find((s) => s.id === d.id);
    const prev = byId.get(d.id) || {};
    byId.set(d.id, { ...prev, id: d.id, title: meta.title, group: meta.group, result: d.result, actual: d.actual, expected: meta.expected, derived: true, evidence: ['logs/nocturne.jsonl', 'logs/smtc-observer.jsonl', 'latency.json'], checks: d.checks });
  }
  results.runs = [...byId.values()];
  results.finalizedAt = new Date().toISOString();
  fs.writeFileSync(resFile, JSON.stringify(results, null, 2));
  return { latency, derived };
}
module.exports = { finalize };
if (require.main === module) {
  const dir = process.argv[2];
  if (!dir) { console.error('usage: finalize-evidence.cjs <evidence-dir>'); process.exit(2); }
  const { derived } = finalize(path.resolve(dir));
  for (const d of derived) console.log(d.id.padEnd(4), d.result.padEnd(8), d.actual);
}
