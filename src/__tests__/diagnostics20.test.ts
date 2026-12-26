import { describe, expect, it } from 'vitest';
import { buildDiagnostics, reportToText, UNAVAILABLE } from '../services/diagnosticsReport';
import type { DiagnosticsInput } from '../services/diagnosticsReport';
import { EMPTY_SNAPSHOT } from '../services/media/mediaTracker';

const base = (over: Partial<DiagnosticsInput> = {}): DiagnosticsInput => ({
  state: { source: 'demo', media: EMPTY_SNAPSHOT, lyrics: { phase: 'idle', discovery: 'IDLE', candidates: [] } },
  clock: null, lastSmtcUpdateAt: null, now: 1000, providers: null, render: null, appVersion: '2.0.0', ...over,
});

describe('diagnostics 2.0: nothing is fabricated', () => {
  it('reports unavailable for every unmeasured value', () => {
    const r = buildDiagnostics(base());
    expect(r.clock.estimatedPosition).toBe(UNAVAILABLE);
    expect(r.clock.currentDrift).toBe(UNAVAILABLE);
    expect(r.constellation.frameRate).toBe(UNAVAILABLE);
    expect(r.constellation.particles).toBe(UNAVAILABLE);
    expect(r.constellation.visibleWords).toBe(UNAVAILABLE);
    expect(r.lyrics.matchingConfidence).toBe(UNAVAILABLE);
    expect(r.media.lastMetadataUpdate).toBe(UNAVAILABLE);
    expect(r.media.title).toBe(UNAVAILABLE);
  });
  it('shows render values only when measured', () => {
    const c = buildDiagnostics(base({ render: { running: true, fps: 59.6, worstFrameMs: 21.4, idle: false, visibleWords: 12, particles: 80 } })).constellation;
    expect(c.frameRate).toBe('60 fps');
    expect(c.visibleWords).toBe(12);
    expect(c.particles).toBe(80);
    expect(c.animationState).toBe('animating');
    expect(c.worstFrameGap).toBe('21 ms');
  });
  it('explains a low idle frame rate and handles a render loop without data yet', () => {
    expect(String(buildDiagnostics(base({ render: { running: true, fps: 15, worstFrameMs: 70, idle: true, visibleWords: 3, particles: 40 } })).constellation.frameRate)).toContain('idle');
    expect(buildDiagnostics(base({ render: { running: true, fps: null, worstFrameMs: null, idle: false, visibleWords: null, particles: null } })).constellation.frameRate).toBe(UNAVAILABLE);
  });
});

describe('diagnostics 2.0: redaction', () => {
  const active = base({
    state: { source: 'music', media: { ...EMPTY_SNAPSHOT, presence: 'active', status: 'playing', info: { title: 'Secret Song', artist: 'Private Artist' } }, lyrics: { phase: 'ready', discovery: 'READY', candidates: [], timingMode: 'word-exact' } },
    lastSmtcUpdateAt: 400, providers: [{ id: 'lrclib', displayName: 'LRCLIB', configured: false, state: 'permission-required', authorization: 'not authorised' }],
  });
  it('hides track title and artist in the exported text by default', () => {
    const txt = reportToText(buildDiagnostics(active));
    expect(txt).not.toContain('Secret Song');
    expect(txt).not.toContain('Private Artist');
    expect(txt).toContain('present (hidden in export)');
  });
  it('can include them for the on-screen view', () => {
    expect(buildDiagnostics(active, { includeTrack: true }).media.title).toBe('Secret Song');
  });
  it('reports provider state without any credential field and metadata age', () => {
    const r = buildDiagnostics(active);
    expect(Object.keys(r.providers[0]).sort()).toEqual(['authorization', 'configured', 'id', 'lastRequestResult', 'name', 'state']);
    expect(r.media.lastMetadataUpdate).toBe('1 s ago');
    expect(r.lyrics.timingFormat).toBe('word-exact');
  });
});
