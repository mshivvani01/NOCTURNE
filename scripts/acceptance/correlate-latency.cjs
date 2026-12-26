#!/usr/bin/env node
'use strict';
/**
 * Detection latency = (time NOCTURNE's main process published the matching state) - (time an INDEPENDENT read-only SMTC
 * observer (acceptance/windows/Watch-Smtc.ps1) first saw the change). Both timestamps come from the same machine clock.
 * Resolution is limited by the observer's 250 ms poll; the helper polls at 1 s; Windows/Spotify's own delay in updating
 * SMTC is invisible to both. A matched NOCTURNE state must be a TRANSITION into the predicate (the previous NOCTURNE
 * state did not already satisfy it), so an older identical state cannot be mistaken for the detection.
 * Unmatched events are reported, never dropped. Nothing here is invented: no events in => no statistics out.
 */
const path = require('node:path');
const { readJsonl } = require('./jsonl.cjs');
const { isSpotifyApp } = require('./spotify-pattern.cjs');
const MATCH_WINDOW_MS = 15000;
const EARLY_TOLERANCE_MS = 1500;

const norm = (s) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '');
function predicateFor(ev) {
  const sp = ev.spotify || {};
  switch (ev.type) {
    case 'session-lost': return (r) => r.provider === 'available' && r.session === false;
    case 'session-appear': return (r) => r.session === true && isSpotifyApp(r.app);
    case 'track': return (r) => r.session === true && isSpotifyApp(r.app) && norm(r.title) === norm(sp.title);
    case 'status': return (r) => r.session === true && isSpotifyApp(r.app) && norm(r.title) === norm(sp.title) && r.status === sp.status;
    default: return null;
  }
}
const pct = (sorted, p) => (sorted.length ? sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] : null);

function correlate(nocturneRecords, watcherRecords, budgetMs) {
  const states = nocturneRecords.filter((r) => r.kind === 'state').sort((a, b) => a.t - b.t);
  const events = watcherRecords.filter((r) => r.kind === 'change' && r.type !== 'init').sort((a, b) => a.t - b.t);
  const rows = [];
  for (const ev of events) {
    const pred = predicateFor(ev);
    if (!pred) continue;
    let hit = null;
    for (let i = 0; i < states.length; i++) {
      const s = states[i];
      if (s.t < ev.t - EARLY_TOLERANCE_MS) continue;
      if (s.t > ev.t + MATCH_WINDOW_MS) break;
      // with no earlier NOCTURNE state we cannot prove a transition, so the first state only counts if it is strictly AFTER the sighting
      if (pred(s) && (i === 0 ? s.t >= ev.t : !pred(states[i - 1]))) { hit = s; break; }
    }
    rows.push({ type: ev.type, observerAtMs: ev.t, observerTo: ev.to, nocturneAtMs: hit ? hit.t : null, latencyMs: hit ? hit.t - ev.t : null, matched: !!hit });
  }
  const matched = rows.filter((r) => r.matched);
  const lat = matched.map((r) => r.latencyMs).sort((a, b) => a - b);
  const byType = {};
  for (const r of rows) (byType[r.type] ||= []).push(r);
  const summary = {
    events: rows.length, matched: matched.length, unmatched: rows.length - matched.length,
    minMs: lat.length ? lat[0] : null, medianMs: pct(lat, 50), p95Ms: pct(lat, 95), maxMs: lat.length ? lat[lat.length - 1] : null,
    budgetMs, withinBudget: lat.length > 0 && rows.length === matched.length && pct(lat, 95) <= budgetMs,
    byType: Object.fromEntries(Object.entries(byType).map(([k, v]) => [k, { events: v.length, matched: v.filter((x) => x.matched).length, maxMs: Math.max(...v.filter((x) => x.matched).map((x) => x.latencyMs), -Infinity) === -Infinity ? null : Math.max(...v.filter((x) => x.matched).map((x) => x.latencyMs)) }])),
  };
  return { summary, rows, definition: 'latency = NOCTURNE main-process publish time minus independent observer first sighting (see header of correlate-latency.cjs)' };
}

module.exports = { correlate, MATCH_WINDOW_MS };

if (require.main === module) {
  const [nocFile, watchFile, budgetArg] = process.argv.slice(2);
  if (!nocFile || !watchFile) { console.error('usage: correlate-latency.cjs <nocturne.jsonl> <observer.jsonl> [budgetMs]'); process.exit(2); }
  const result = correlate(readJsonl(path.resolve(nocFile)).records, readJsonl(path.resolve(watchFile)).records, Number(budgetArg) || 3000);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}
