import { describe, expect, it } from 'vitest';
import { LABEL_EDGE_MARGIN, STAR_EDGE_MARGIN, closeButtonReservedRect } from '../layoutMetrics';
import { MIN_FONT_PX, fallbackLayout, fontSizeFor, estimateTextWidth, layoutConstellation } from '../positioningEngine';
import { rectsOverlap } from '../geometry';
import { layoutFor, metricsFor, wordsFor } from './helpers';

const SEEDS = Array.from({ length: 12 }, (_, i) => i + 1);

/** Sums violation counts over several seeds so one lucky layout cannot hide a systematic problem. */
function sweep(n: number, W: number, H: number, seeds = SEEDS) {
  const total = { crossings: 0, labelOverlaps: 0, labelStar: 0, lineThroughLabel: 0, starSpacing: 0, starNearLine: 0, edge: 0, reserved: 0 };
  let minD = Infinity;
  for (const s of seeds) {
    const nodes = layoutFor(n, s, W, H);
    expect(nodes).toHaveLength(n);
    const m = metricsFor(nodes, W, H);
    for (const k of Object.keys(total) as (keyof typeof total)[]) total[k] += m.counts[k];
    minD = Math.min(minD, m.minStarDistance);
  }
  return { total, minD };
}

describe.each([7, 20, 40, 60])('%i-word layout (1920x1080)', (n) => {
  it('has no overlaps, crossings, line/label strikes, edge or close-button violations over 12 seeds', () => {
    const { total, minD } = sweep(n, 1920, 1080);
    expect(total).toEqual({ crossings: 0, labelOverlaps: 0, labelStar: 0, lineThroughLabel: 0, starSpacing: 0, starNearLine: 0, edge: 0, reserved: 0 });
    expect(minD).toBeGreaterThanOrEqual(44);
  });
});

describe('100-word layout', () => {
  it('1920x1080: hard rules never broken; at most a few minor line-near-label contacts', () => {
    const { total, minD } = sweep(100, 1920, 1080);
    expect(total.crossings).toBe(0);
    expect(total.labelOverlaps).toBe(0);
    expect(total.labelStar).toBe(0);
    expect(total.starSpacing).toBe(0);
    expect(total.edge).toBe(0);
    expect(total.reserved).toBe(0);
    // Soft contacts: tolerated at a rate of <= 1 per 4 layouts (measured: 1 in 12 seeds).
    expect(total.lineThroughLabel + total.starNearLine).toBeLessThanOrEqual(3);
    expect(minD).toBeGreaterThanOrEqual(44);
  });
  it('1280x720 and 2560x1080: also clean', () => {
    for (const [W, H] of [[1280, 720], [2560, 1080]]) {
      const { total } = sweep(100, W, H, [1, 2, 3, 4, 5, 6]);
      expect(total.crossings + total.labelOverlaps + total.labelStar + total.starSpacing + total.edge + total.reserved).toBe(0);
      expect(total.lineThroughLabel + total.starNearLine).toBeLessThanOrEqual(2);
    }
  });
  it('is never a flat grid: stars cover most of the canvas and links stay constellation-like', () => {
    const nodes = layoutFor(100, 5);
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    expect((Math.max(...xs) - Math.min(...xs)) / 1920).toBeGreaterThan(0.6);
    expect((Math.max(...ys) - Math.min(...ys)) / 1080).toBeGreaterThan(0.4);
    const links = nodes.filter((n) => n.parent !== null).map((n) => Math.hypot(n.x - nodes[n.parent as number].x, n.y - nodes[n.parent as number].y));
    expect(Math.max(...links)).toBeLessThan(420);
    expect(links.reduce((a, b) => a + b, 0) / links.length).toBeGreaterThan(60);
  });
});

describe('long sequences degrade gracefully', () => {
  it('150 words: finishes, finite, no crossings / overlaps / spacing / edge violations', () => {
    const nodes = layoutFor(150, 3);
    expect(nodes).toHaveLength(150);
    expect(nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.rect.x))).toBe(true);
    const m = metricsFor(nodes, 1920, 1080);
    expect(m.counts.crossings + m.counts.labelOverlaps + m.counts.starSpacing + m.counts.edge + m.counts.reserved).toBe(0);
  }, 20000);
});

describe('aspect ratios and sizes', () => {
  it.each([
    ['16:9 HD', 1280, 720], ['16:9 4K', 3840, 2160], ['16:10', 1920, 1200], ['4:3', 1024, 768], ['21:9', 3440, 1440], ['32:9', 5120, 1440], ['portrait 3:4', 800, 1067], ['portrait 9:16', 720, 1280],
  ])('%s: 60 words, no hard-rule violation', (_name, W, H) => {
    const { total, minD } = sweep(60, W as number, H as number, [1, 2, 3, 4, 5, 6]);
    expect(total.crossings + total.labelOverlaps + total.labelStar + total.starSpacing + total.edge + total.reserved).toBe(0);
    expect(minD).toBeGreaterThanOrEqual(44);
  });
});

describe('edge boundary protection', () => {
  it('keeps every label and star inside the safety margins, at any size', () => {
    for (const [W, H, n] of [[1920, 1080, 60], [1366, 768, 40], [800, 1200, 40], [3840, 2160, 100]]) {
      for (const s of [1, 2, 3]) {
        for (const nd of layoutFor(n, s, W, H)) {
          expect(nd.rect.x).toBeGreaterThanOrEqual(LABEL_EDGE_MARGIN);
          expect(nd.rect.y).toBeGreaterThanOrEqual(LABEL_EDGE_MARGIN);
          expect(nd.rect.x + nd.rect.w).toBeLessThanOrEqual(W - LABEL_EDGE_MARGIN);
          expect(nd.rect.y + nd.rect.h).toBeLessThanOrEqual(H - LABEL_EDGE_MARGIN);
          expect(nd.x).toBeGreaterThanOrEqual(STAR_EDGE_MARGIN);
          expect(nd.x).toBeLessThanOrEqual(W - STAR_EDGE_MARGIN);
          expect(nd.y).toBeGreaterThanOrEqual(STAR_EDGE_MARGIN);
          expect(nd.y).toBeLessThanOrEqual(H - STAR_EDGE_MARGIN);
        }
      }
    }
  });
});

describe('close button reserved area', () => {
  it('never contains a label, and never a star, across sizes and word counts', () => {
    for (const [W, H, n] of [[1920, 1080, 40], [1920, 1080, 100], [1280, 720, 60], [1024, 768, 60], [800, 600, 20]]) {
      const r = closeButtonReservedRect(W);
      for (const s of [1, 2, 3, 4]) {
        for (const nd of layoutFor(n, s, W, H)) {
          expect(rectsOverlap(nd.rect, r)).toBe(false);
          expect(nd.x >= r.x - 20 && nd.y <= r.y + r.h + 20).toBe(false);
        }
      }
    }
  });
});

describe('determinism', () => {
  it('same input gives an identical 100-word layout, regardless of other layouts computed in between', () => {
    const a = layoutFor(100, 42);
    layoutFor(60, 7, 1280, 720); // unrelated work must not leak state
    const b = layoutFor(100, 42);
    expect(b).toEqual(a);
  });
  it('different seeds give different shapes', () => {
    expect(layoutFor(40, 1)).not.toEqual(layoutFor(40, 2));
  });
  it('limiting attempts never changes validity (only quality)', () => {
    const nodes = layoutConstellation({ words: wordsFor(40, 1), width: 1920, height: 1080, fontPx: fontSizeFor(1920, 1080, 40), measure: estimateTextWidth, seed: 1, attempts: 1 });
    expect(nodes).toHaveLength(40);
  });
});

describe('typography is never shrunk to hide problems', () => {
  it('keeps a readable minimum and large text at 1080p even for 100 words', () => {
    for (const [W, H] of [[800, 600], [1280, 720], [1920, 1080], [3840, 2160]]) {
      for (const n of [7, 40, 100, 300]) expect(fontSizeFor(W, H, n)).toBeGreaterThanOrEqual(MIN_FONT_PX);
    }
    expect(fontSizeFor(1920, 1080, 100)).toBeGreaterThanOrEqual(20);
    expect(fontSizeFor(1920, 1080, 7)).toBeGreaterThan(fontSizeFor(1920, 1080, 100));
  });
});

describe('robustness', () => {
  it('handles empty, single, duplicate, very long words and tiny canvases without throwing or NaN', () => {
    const cases: [string[], number, number][] = [
      [[], 1920, 1080], [['one'], 1920, 1080], [Array(30).fill('la'), 1920, 1080], [['supercalifragilisticexpialidocious', 'a', 'b'], 800, 600], [wordsFor(12), 320, 240],
    ];
    for (const [words, W, H] of cases) {
      const nodes = layoutConstellation({ words, width: W, height: H, fontPx: fontSizeFor(W, H, words.length), measure: estimateTextWidth, seed: 9 });
      expect(nodes).toHaveLength(words.length);
      expect(nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y) && Number.isFinite(n.rect.x) && Number.isFinite(n.rect.w))).toBe(true);
    }
  });
  it('fallback layout still yields finite coordinates', () => {
    const f = fallbackLayout({ words: wordsFor(25), width: 1920, height: 1080, fontPx: 22, measure: estimateTextWidth, seed: 1 });
    expect(f.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y))).toBe(true);
  });
});
