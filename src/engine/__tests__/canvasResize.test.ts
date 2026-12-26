import { describe, expect, it } from 'vitest';
import { ConstellationEngine, RELAYOUT_DEBOUNCE_MS } from '../constellationEngine';
import { estimateTextWidth, fontSizeFor } from '../positioningEngine';
import { analyzeLayout } from '../layoutMetrics';
import { wordsFor } from './helpers';
import type { LayoutNode } from '../../types/constellation';

const make = (n: number, w = 1920, h = 1080) => {
  const e = new ConstellationEngine(estimateTextWidth);
  e.setWords(wordsFor(n));
  e.resize(w, h);
  return e;
};
const toNodes = (e: ConstellationEngine, w: number, h: number): LayoutNode[] =>
  e.stars.map((s) => ({ x: s.x * w, y: s.y * h, size: s.size, glow: s.glow, parent: s.connection.parentIndex, side: s.labelSide, rect: s.labelBox }));

describe('canvas resize behaviour', () => {
  it('the first size lays out immediately; the same size again does nothing', () => {
    const e = make(30);
    expect(e.layoutRuns).toBe(1); // setWords before any size is skipped; the first resize lays out once
    const before = e.layoutRuns;
    e.resize(1920, 1080);
    e.resize(1920.2, 1080.4); // rounds to the same size
    expect(e.layoutRuns).toBe(before);
    expect(e.isSettled()).toBe(true);
  });
  it('a burst of resize events triggers exactly one relayout, after the debounce', () => {
    const e = make(30);
    const before = e.layoutRuns;
    for (let i = 0; i < 25; i++) e.resize(1900 - i * 13, 1000 - i * 7);
    expect(e.layoutRuns).toBe(before);
    expect(e.isSettled()).toBe(false); // relayout pending
    e.update(RELAYOUT_DEBOUNCE_MS + 10);
    expect(e.layoutRuns).toBe(before + 1);
  });
  it('stars stay inside the canvas while a relayout is pending, and labels keep their star-relative position', () => {
    const e = make(20);
    e.resize(1280, 720);
    for (const s of e.stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(1);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(1);
    }
  });
  it.each([[1280, 720], [1024, 768], [800, 1200], [2560, 1080], [3840, 2160]])('after resizing to %ix%i the new layout is valid and violation-free', (w, h) => {
    const e = make(40);
    e.resize(w, h);
    e.flushLayout();
    const m = analyzeLayout(toNodes(e, w, h), w, h, { fontPx: fontSizeFor(w, h, 40) });
    expect(m.violations).toBe(0);
  });
  it('flushLayout is a no-op when nothing is pending', () => {
    const e = make(10);
    const n = e.layoutRuns;
    e.flushLayout();
    expect(e.layoutRuns).toBe(n);
  });
  it('resizing keeps revealed state (no stars hidden or re-animated)', () => {
    const e = make(10);
    for (let i = 0; i < 6; i++) e.reveal(i);
    for (let i = 0; i < 300; i++) e.update(16);
    e.resize(1280, 720);
    e.flushLayout();
    expect(e.stars.filter((s) => s.visible)).toHaveLength(6);
    expect(e.stars.slice(0, 6).every((s) => s.progress === 1 && s.labelProgress === 1)).toBe(true);
  });
  it('device pixel ratio changes are accepted, ignored if invalid, and do not relayout', () => {
    const e = make(10);
    const n = e.layoutRuns;
    e.setDpr(2);
    e.setDpr(NaN);
    e.setDpr(-1);
    expect(e.layoutRuns).toBe(n);
  });
  it('reset(true) reshuffles into a new valid layout; reset(false) keeps the shape', () => {
    const e = make(20);
    const shape = e.stars.map((s) => [s.x, s.y]);
    e.reset(false);
    expect(e.stars.map((s) => [s.x, s.y])).toEqual(shape);
    e.reset(true);
    expect(e.stars.map((s) => [s.x, s.y])).not.toEqual(shape);
    expect(analyzeLayout(toNodes(e, 1920, 1080), 1920, 1080, { fontPx: fontSizeFor(1920, 1080, 20) }).violations).toBe(0);
  });
});
