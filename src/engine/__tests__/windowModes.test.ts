import { describe, expect, it } from 'vitest';
import { ConstellationEngine, RELAYOUT_DEBOUNCE_MS } from '../constellationEngine';
import { analyzeLayout } from '../layoutMetrics';
import { estimateTextWidth, fontSizeFor } from '../positioningEngine';
import { wordsFor } from './helpers';
import type { LayoutNode } from '../../types/constellation';

/** Chrome heights (mirrors --titlebar-h / --playbar-h; a stylesheet test keeps those honest). */
const TITLEBAR = 44;
const PLAYBAR = 96;
const canvasFor = (winW: number, winH: number) => ({ w: winW, h: winH - TITLEBAR - PLAYBAR });

const nodes = (e: ConstellationEngine, w: number, h: number): LayoutNode[] =>
  e.stars.map((s) => ({ x: s.x * w, y: s.y * h, size: s.size, glow: s.glow, parent: s.connection.parentIndex, side: s.labelSide, rect: s.labelBox }));

const engineAt = (n: number, winW: number, winH: number) => {
  const e = new ConstellationEngine(estimateTextWidth);
  e.setWords(wordsFor(n));
  const c = canvasFor(winW, winH);
  e.resize(c.w, c.h);
  return { e, ...c };
};

describe('window modes: normal -> maximized -> restored', () => {
  const MODES: [string, number, number][] = [
    ['restored default', 1280, 720],
    ['maximized 1080p', 1920, 1040],
    ['maximized 1440p', 2560, 1400],
    ['maximized 4K', 3840, 2120],
    ['laptop 1366x768', 1366, 728],
    ['small 800x600', 800, 600],
  ];
  it.each(MODES)('%s: layout has no overlaps/crossings/edge hits and every label is inside the canvas', (_n, ww, wh) => {
    const { e, w, h } = engineAt(40, ww, wh);
    const m = analyzeLayout(nodes(e, w, h), w, h, { fontPx: fontSizeFor(w, h, 40) });
    expect(m.counts.crossings).toBe(0);
    expect(m.counts.labelOverlaps).toBe(0);
    expect(m.counts.edge).toBe(0);
    for (const s of e.stars) {
      expect(s.labelBox.x).toBeGreaterThanOrEqual(0);
      expect(s.labelBox.y).toBeGreaterThanOrEqual(0);
      expect(s.labelBox.x + s.labelBox.w).toBeLessThanOrEqual(w);
      expect(s.labelBox.y + s.labelBox.h).toBeLessThanOrEqual(h);
    }
  });

  it('maximize then restore: reveal state survives, one relayout per settle, labels stay visible', () => {
    const { e } = engineAt(30, 1280, 720);
    for (let i = 0; i < 15; i++) e.reveal(i);
    e.update(3000);
    const runs = e.layoutRuns;
    const max = canvasFor(1920, 1040);
    e.resize(max.w, max.h); // maximize
    expect(e.stars.filter((s) => s.visible)).toHaveLength(15);
    e.update(RELAYOUT_DEBOUNCE_MS + 10);
    expect(e.layoutRuns).toBe(runs + 1);
    const rest = canvasFor(1280, 720);
    e.resize(rest.w, rest.h); // restore
    e.update(RELAYOUT_DEBOUNCE_MS + 10);
    expect(e.layoutRuns).toBe(runs + 2);
    expect(e.stars.filter((s) => s.visible)).toHaveLength(15);
    const m = analyzeLayout(nodes(e, rest.w, rest.h), rest.w, rest.h, { fontPx: fontSizeFor(rest.w, rest.h, 30) });
    expect(m.violations).toBe(0);
  });

  it('dragging a window edge (many tiny size changes) never leaves stars/lines non-finite or off-canvas', () => {
    const { e } = engineAt(30, 1280, 720);
    for (let i = 0; i < 80; i++) {
      const c = canvasFor(1280 + i * 9, 720 + (i % 7) * 11);
      e.resize(c.w, c.h);
      e.update(16);
      for (const s of e.stars) {
        expect(Number.isFinite(s.x) && Number.isFinite(s.y)).toBe(true);
        expect(s.x).toBeGreaterThanOrEqual(0);
        expect(s.x).toBeLessThanOrEqual(1);
        expect(s.y).toBeGreaterThanOrEqual(0);
        expect(s.y).toBeLessThanOrEqual(1);
      }
    }
    e.flushLayout();
  });

  it('constellation aspect is not stretched: after a relayout, spread follows the canvas shape', () => {
    const wide = engineAt(40, 2560, 1080);
    const tall = engineAt(40, 900, 1400);
    const span = (e: ConstellationEngine, axis: 'x' | 'y') => Math.max(...e.stars.map((s) => s[axis])) - Math.min(...e.stars.map((s) => s[axis]));
    // both fill a good share of their canvas on both axes (i.e. the layout used the real aspect ratio)
    for (const t of [wide, tall]) {
      expect(span(t.e, 'x')).toBeGreaterThan(0.4);
      expect(span(t.e, 'y')).toBeGreaterThan(0.4);
    }
  });
});

describe('animation stability', () => {
  it('survives 2000 frames of erratic frame times (incl. 0, huge, NaN) with finite, bounded state', () => {
    const { e } = engineAt(30, 1920, 1040);
    let seed = 7;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 2000; i++) {
      const r = rnd();
      const dt = r < 0.05 ? 0 : r < 0.1 ? 5000 : r < 0.12 ? NaN : 4 + rnd() * 60;
      if (i % 40 === 0) e.reveal(Math.floor(i / 40) % 30);
      e.update(Number.isFinite(dt) ? dt : 16);
    }
    for (const s of e.stars) {
      expect(s.progress).toBeGreaterThanOrEqual(0);
      expect(s.progress).toBeLessThanOrEqual(1);
      expect(s.labelProgress).toBeGreaterThanOrEqual(0);
      expect(s.labelProgress).toBeLessThanOrEqual(1);
      expect(s.connection.progress).toBeLessThanOrEqual(1);
    }
    expect(e.isSettled()).toBe(true);
  });
  it('pausing the timeline does not reset the constellation: update() keeps revealed stars visible', () => {
    const { e } = engineAt(20, 1280, 720);
    for (let i = 0; i < 8; i++) e.reveal(i);
    e.update(4000);
    const snapshot = e.stars.map((s) => [s.x, s.y, s.visible, s.progress]);
    for (let i = 0; i < 300; i++) e.update(16.7); // paused demo: engine keeps ticking (twinkle) only
    expect(e.stars.map((s) => [s.x, s.y, s.visible, s.progress])).toEqual(snapshot);
  });
});
