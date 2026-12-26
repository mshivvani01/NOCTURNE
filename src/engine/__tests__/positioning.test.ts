import { describe, expect, it } from 'vitest';
import { estimateTextWidth, fallbackLayout, fontSizeFor, layoutConstellation, segmentsIntersect, rectsOverlap } from '../positioningEngine';
import type { LayoutNode } from '../../types/constellation';

const WORDS = (n: number) => Array.from({ length: n }, (_, i) => ['stars', 'I', 'tonight', 'quiet', 'silver', 'the', 'wandering'][i % 7]);
const input = (n: number, seed: number, width = 1920, height = 1080) => ({
  words: WORDS(n), width, height, fontPx: fontSizeFor(width, height, n), measure: estimateTextWidth, seed,
});

function problems(nodes: LayoutNode[], w: number, h: number) {
  let starOverlap = 0, labelOverlap = 0, crossings = 0, edge = 0;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    if (a.rect.x < 0 || a.rect.y < 0 || a.rect.x + a.rect.w > w || a.rect.y + a.rect.h > h) edge++;
    if (a.x < 0 || a.y < 0 || a.x > w || a.y > h) edge++;
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) < 24) starOverlap++;
      if (rectsOverlap(a.rect, b.rect)) labelOverlap++;
      const pa = a.parent !== null ? nodes[a.parent] : null;
      const pb = b.parent !== null ? nodes[b.parent] : null;
      if (pa && pb && a.parent !== b.parent && a.parent !== j && b.parent !== i && segmentsIntersect(a, pa, b, pb)) crossings++;
    }
  }
  return { starOverlap, labelOverlap, crossings, edge };
}

describe('layoutConstellation', () => {
  it('is deterministic for a seed', () => {
    expect(layoutConstellation(input(12, 7))).toEqual(layoutConstellation(input(12, 7)));
  });
  it.each([7, 20, 40, 60])('produces clean layouts for %i words on 1920x1080', (n) => {
    let totals = { starOverlap: 0, labelOverlap: 0, crossings: 0, edge: 0 };
    for (let seed = 1; seed <= 40; seed++) {
      const nodes = layoutConstellation(input(n, seed));
      expect(nodes).toHaveLength(n);
      const p = problems(nodes, 1920, 1080);
      totals = { starOverlap: totals.starOverlap + p.starOverlap, labelOverlap: totals.labelOverlap + p.labelOverlap, crossings: totals.crossings + p.crossings, edge: totals.edge + p.edge };
    }
    // eslint-disable-next-line no-console -- diagnostic output of the benchmark-style test
    console.log(`n=${n}`, totals);
    // Up to 40 words: strictly clean. 60 words on 1080p is very dense, so a handful of near-misses over 40 seeds is tolerated.
    const labelBudget = n <= 40 ? 0 : 6;
    expect(totals.starOverlap).toBe(0);
    expect(totals.labelOverlap).toBeLessThanOrEqual(labelBudget);
    expect(totals.crossings).toBeLessThanOrEqual(n <= 20 ? 0 : 20);
    expect(totals.edge).toBe(0);
  });
  it('works on small and portrait screens', () => {
    for (const [w, h] of [[1280, 720], [1366, 768], [3840, 2160], [800, 1200]]) {
      const nodes = layoutConstellation(input(30, 3, w, h));
      const p = problems(nodes, w, h);
      expect(p.starOverlap).toBe(0);
      expect(p.edge).toBe(0);
    }
  });
  it('fallback layout always yields finite coordinates', () => {
    const nodes = fallbackLayout(input(25, 1));
    expect(nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))).toBe(true);
  });
});
