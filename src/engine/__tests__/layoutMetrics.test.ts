import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  LABEL_EDGE_MARGIN, LABEL_GAP, STAR_EDGE_MARGIN, analyzeLayout, closeButtonReservedRect, edgeHitsLabel, labelsCollide, minStarSpacing, starInsideLabel,
} from '../layoutMetrics';
import { node } from './helpers';

const W = 1920;
const H = 1080;

describe('label collision detection', () => {
  const a = { x: 100, y: 100, w: 80, h: 20 };
  it('flags overlapping label boxes', () => {
    expect(labelsCollide(a, { x: 150, y: 105, w: 80, h: 20 })).toBe(true);
  });
  it('flags boxes closer than the required gap, accepts boxes at the gap', () => {
    expect(labelsCollide(a, { x: 100, y: 120 + LABEL_GAP - 1, w: 80, h: 20 })).toBe(true);
    expect(labelsCollide(a, { x: 100, y: 120 + LABEL_GAP + 1, w: 80, h: 20 })).toBe(false);
  });
  it('is symmetric and false for distant boxes', () => {
    const b = { x: 600, y: 600, w: 80, h: 20 };
    expect(labelsCollide(a, b)).toBe(false);
    expect(labelsCollide(b, a)).toBe(false);
  });
  it('counts overlapping labels in analyzeLayout', () => {
    const nodes = [node(300, 300, null, { x: 260, y: 320, w: 80, h: 22 }), node(500, 300, 0, { x: 310, y: 325, w: 80, h: 22 })];
    expect(analyzeLayout(nodes, W, H).counts.labelOverlaps).toBe(1);
  });
  it('detects a star core inside another star\'s label, and a line through a label', () => {
    expect(starInsideLabel(150, 110, { x: 100, y: 100, w: 80, h: 20 })).toBe(true);
    expect(starInsideLabel(400, 400, { x: 100, y: 100, w: 80, h: 20 })).toBe(false);
    expect(edgeHitsLabel({ x: 0, y: 110 }, { x: 300, y: 110 }, { x: 100, y: 100, w: 80, h: 20 })).toBe(true);
    expect(edgeHitsLabel({ x: 0, y: 300 }, { x: 300, y: 300 }, { x: 100, y: 100, w: 80, h: 20 })).toBe(false);
  });
});

describe('line crossing detection', () => {
  const far = (x: number, y: number) => ({ x: x - 20, y: y + 700, w: 40, h: 20 }); // labels parked out of the way
  it('counts two edges that cross in an X', () => {
    const nodes = [node(400, 300, null, far(400, 300)), node(800, 500, 0, far(800, 500)), node(400, 500, null, far(400, 500)), node(800, 300, 2, far(800, 300))];
    expect(analyzeLayout(nodes, W, H).counts.crossings).toBe(1);
  });
  it('does not count edges that share a star or do not meet', () => {
    const nodes = [node(400, 300, null, far(400, 300)), node(800, 300, 0, far(800, 300)), node(800, 600, 1, far(800, 600)), node(1200, 300, 1, far(1200, 300))];
    expect(analyzeLayout(nodes, W, H).counts.crossings).toBe(0);
  });
  it('flags a line passing too close to an unrelated star', () => {
    const nodes = [node(400, 300, null, far(400, 300)), node(900, 300, 0, far(900, 300)), node(650, 310, null, far(650, 310))];
    expect(analyzeLayout(nodes, W, H).counts.starNearLine).toBe(1);
  });
});

describe('edge boundary protection', () => {
  it('flags a label or star outside the canvas safety margin', () => {
    const inside = [node(900, 500, null, { x: 860, y: 520, w: 80, h: 22 })];
    expect(analyzeLayout(inside, W, H).counts.edge).toBe(0);
    const labelOut = [node(900, 500, null, { x: LABEL_EDGE_MARGIN - 3, y: 520, w: 80, h: 22 })];
    expect(analyzeLayout(labelOut, W, H).counts.edge).toBe(1);
    const starOut = [node(STAR_EDGE_MARGIN - 2, 500, null, { x: 100, y: 520, w: 80, h: 22 })];
    expect(analyzeLayout(starOut, W, H).counts.edge).toBe(1);
    const bottomOut = [node(900, 500, null, { x: 860, y: H - 10, w: 80, h: 22 })];
    expect(analyzeLayout(bottomOut, W, H).counts.edge).toBe(1);
  });
});

describe('window chrome vs canvas', () => {
  const css = readFileSync(join(__dirname, '../../styles/constellation.css'), 'utf8');
  const globalCss = readFileSync(join(__dirname, '../../styles/global.css'), 'utf8');
  const px = (src: string, name: string) => Number(new RegExp(`${name}:\\s*(\\d+)px`).exec(src)?.[1]);

  it('title bar and playback bar are laid out outside the canvas (canvas is inset by at least their heights)', () => {
    const titlebar = px(globalCss, '--titlebar-h');
    const playbar = px(globalCss, '--playbar-h');
    expect(titlebar).toBeGreaterThanOrEqual(32);
    expect(playbar).toBeGreaterThanOrEqual(80);
    const canvas = /\.constellation-canvas\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(canvas).toMatch(/top:\s*var\(--titlebar-h\)/);
    expect(canvas).toMatch(/bottom:\s*var\(--playbar-h\)/);
    expect(canvas).toMatch(/height:\s*calc\(100% - var\(--titlebar-h\) - var\(--playbar-h\)\)/);
  });
  it('the reserved area no longer takes space from the canvas', () => {
    const r = closeButtonReservedRect(W);
    expect(r.w * r.h).toBe(0);
    expect(r.x).toBeGreaterThanOrEqual(W); // beyond the right edge
  });
});

describe('star spacing', () => {
  it('flags stars closer than the minimum spacing and grows with type size', () => {
    const far = (x: number, y: number) => ({ x: x - 20, y: y + 700, w: 40, h: 20 });
    const nodes = [node(500, 300, null, far(500, 300)), node(500 + minStarSpacing(20) - 4, 300, 0, far(560, 300))];
    expect(analyzeLayout(nodes, W, H, { fontPx: 20 }).counts.starSpacing).toBe(1);
    expect(minStarSpacing(40)).toBeGreaterThan(minStarSpacing(10));
  });
});
