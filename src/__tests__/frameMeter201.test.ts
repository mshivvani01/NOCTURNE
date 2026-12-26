import { describe, expect, it } from 'vitest';
import { FrameMeter } from '../engine/frameMeter';
import { MAX_DIAGNOSTICS_CHARS, parseDiagnosticsSaveRequest, parseDiagnosticsSaveResponse } from '../../electron/diagnosticsExport';

describe('frame meter 2.0.1', () => {
  it('reports nothing until enough frames exist', () => {
    const m = new FrameMeter();
    for (let i = 0; i < 5; i++) m.record(i * 16);
    expect(m.snapshot(100).fps).toBe(null);
  });
  it('measures a steady 60 fps and the worst gap', () => {
    const m = new FrameMeter();
    for (let i = 0; i < 60; i++) m.record(1000 + i * (1000 / 60));
    m.record(1000 + 60 * (1000 / 60) + 20);
    const s = m.snapshot(2100);
    expect(Math.round(s.fps ?? 0)).toBe(59);
    expect(Math.round(s.worstFrameMs ?? 0)).toBe(37);
  });
  it('measures a throttled 15 fps loop as 15 fps', () => {
    const m = new FrameMeter();
    for (let i = 0; i < 20; i++) m.record(i * (1000 / 15));
    expect(Math.round(m.snapshot(1300).fps ?? 0)).toBe(15);
  });
  it('goes back to unavailable when frames stop arriving, and after reset', () => {
    const m = new FrameMeter();
    for (let i = 0; i < 30; i++) m.record(i * 16);
    expect(m.snapshot(480).fps).not.toBe(null);
    expect(m.snapshot(10000).fps).toBe(null);
    m.reset();
    expect(m.snapshot(480).frames).toBe(0);
  });
  it('ignores invalid timestamps and recovers from a backwards clock', () => {
    const m = new FrameMeter();
    m.record(Number.NaN);
    for (let i = 0; i < 10; i++) m.record(5000 + i * 16);
    m.record(10);
    expect(m.snapshot(20).frames).toBe(1);
  });
});

describe('diagnostics export validation 2.0.1', () => {
  const ok = 'NOCTURNE diagnostics (redacted) - v2.0.1\n[media]\nsource: media session\n';
  it('accepts one redacted report string', () => expect(parseDiagnosticsSaveRequest([ok])).toBe(ok));
  it('rejects wrong shape, missing header, oversize and Windows paths', () => {
    expect(parseDiagnosticsSaveRequest([])).toBe(null);
    expect(parseDiagnosticsSaveRequest([ok, 'x'])).toBe(null);
    expect(parseDiagnosticsSaveRequest([42])).toBe(null);
    expect(parseDiagnosticsSaveRequest(['random text'])).toBe(null);
    expect(parseDiagnosticsSaveRequest([ok + 'x'.repeat(MAX_DIAGNOSTICS_CHARS)])).toBe(null);
    expect(parseDiagnosticsSaveRequest([ok + 'path: C:\\Users\\me\\x'])).toBe(null);
  });
  it('checks response shapes', () => {
    expect(parseDiagnosticsSaveResponse({ ok: true })).toEqual({ ok: true });
    expect(parseDiagnosticsSaveResponse({ canceled: true })).toEqual({ canceled: true });
    expect(parseDiagnosticsSaveResponse('x')).toBe(null);
  });
});
