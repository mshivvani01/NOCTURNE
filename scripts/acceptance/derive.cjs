'use strict';
/**
 * Evaluates the scenarios that are DERIVED from logs rather than performed (D01-D05, H08). Pure functions over parsed
 * JSONL records. A derived scenario with no supporting observation is BLOCKED, never PASS.
 */
const { isSpotifyApp } = require('./spotify-pattern.cjs');
const blocked = (id, why) => ({ id, result: 'BLOCKED', actual: 'Not observed: ' + why, checks: [] });
const mk = (id, ok, actual, checks) => ({ id, result: ok ? 'PASS' : 'FAIL', actual, checks });

function deriveResults({ nocturne, watcher, latency, runs, budgetMs }) {
  const states = nocturne.filter((r) => r.kind === 'state');
  const out = [];
  const sessions = states.filter((s) => s.session === true);

  // D01
  const nonSpotifyShown = sessions.filter((s) => !isSpotifyApp(s.app));
  const otherAppSeen = watcher.some((w) => w.kind === 'sample' && Array.isArray(w.sessions) && w.sessions.some((x) => x.app && !isSpotifyApp(x.app) && x.status === 'playing'));
  if (sessions.length === 0) out.push(blocked('D01', 'NOCTURNE never reported a session.'));
  else if (nonSpotifyShown.length) out.push(mk('D01', false, `NOCTURNE published ${nonSpotifyShown.length} state(s) from a non-Spotify app: ${[...new Set(nonSpotifyShown.map((s) => s.app))].join(', ')}`, []));
  else if (!otherAppSeen) out.push(blocked('D01', 'the observer never saw a non-Spotify media session playing, so rejection of other apps was never exercised.'));
  else out.push(mk('D01', true, `${sessions.length} NOCTURNE session states, all Spotify; a non-Spotify session was playing during the run and was never shown.`, []));

  // D02 / D03
  const emptyText = sessions.filter((s) => !s.title || !s.artist);
  out.push(emptyText.length
    ? mk('D02', states[states.length - 1].t > emptyText[0].t, `${emptyText.length} state(s) with empty title/artist observed and NOCTURNE kept publishing afterwards.`, [])
    : blocked('D02', 'no session with an empty title/artist occurred on this machine during the run.'));
  const nullNum = sessions.filter((s) => s.durationMs == null || s.positionMs == null);
  out.push(nullNum.length
    ? mk('D03', states[states.length - 1].t > nullNum[0].t, `${nullNum.length} state(s) with missing duration/position observed and NOCTURNE kept publishing afterwards.`, [])
    : blocked('D03', 'every session reported duration and position; the missing-value path was not exercised on this machine.'));

  // D04 / D05
  const rows = (latency && latency.rows) || [];
  const lost = rows.filter((r) => r.type === 'session-lost');
  if (!lost.length) out.push(blocked('D04', 'the observer saw no Spotify session disappear (S12 not run).'));
  else {
    const bad = lost.filter((r) => !r.matched || r.latencyMs > budgetMs);
    out.push(mk('D04', bad.length === 0, `session-lost events: ${lost.length}; latencies ms: ${lost.map((r) => r.matched ? r.latencyMs : 'UNMATCHED').join(', ')}; budget ${budgetMs} ms.`, []));
  }
  if (!rows.length) out.push(blocked('D05', 'no observer-detected changes to correlate.'));
  else {
    const s = latency.summary;
    out.push(mk('D05', s.withinBudget, `events=${s.events} matched=${s.matched} unmatched=${s.unmatched} min=${s.minMs} median=${s.medianMs} p95=${s.p95Ms} max=${s.maxMs} ms (budget ${budgetMs} ms).`, []));
  }

  // H08
  const r12 = runs.find((r) => r.id === 'S12'), r13 = runs.find((r) => r.id === 'S13');
  if (!r12 || !r13 || !r12.startedAtMs || !r13.endedAtMs) out.push(blocked('H08', 'S12 and S13 were not both run.'));
  else if (r12.result !== 'PASS' || r13.result !== 'PASS') out.push(mk('H08', false, `S12=${r12.result}, S13=${r13.result}.`, []));
  else {
    const ev = nocturne.filter((r) => r.kind === 'helper' && r.t >= r12.startedAtMs && r.t <= r13.endedAtMs && ['exit', 'watchdog', 'error'].includes(r.event));
    out.push(mk('H08', ev.length === 0, ev.length ? `${ev.length} helper failure event(s) during S12-S13: ${ev.map((e) => e.event).join(', ')}` : 'No helper exit/watchdog/error events between the start of S12 and the end of S13: the same helper followed Spotify closing and reopening.', []));
  }
  return out;
}
module.exports = { deriveResults };
