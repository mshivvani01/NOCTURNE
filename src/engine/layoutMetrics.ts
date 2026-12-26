import type { LayoutNode, Rect } from '../types/constellation';
import { inflate, pointInRect, pointSegmentDistance, rectsOverlap, segmentIntersectsRect, segmentsIntersect } from './geometry';

/**
 * Layout quality rules. The layout optimiser and the automated tests use the SAME definitions, so a
 * layout that "passes" is a layout that meets exactly these numbers.
 */

/** Minimum clear gap between two label boxes (px). */
export const LABEL_GAP = 4;
/** A star's core must stay this far outside every other label box (px). Covers the star's glow. */
export const STAR_LABEL_CLEARANCE = 8;
/** A line must pass at least this far from the centre of a star it does not connect to (px). */
export const STAR_LINE_CLEARANCE = 20;
/** Labels must stay this far inside the canvas edge (px). */
export const LABEL_EDGE_MARGIN = 8;
/** Star centres must stay this far inside the canvas edge (px). */
export const STAR_EDGE_MARGIN = 24;
/** Extra clearance around the close button's footprint kept free of stars (px). */
export const RESERVED_STAR_PAD = 20;

/** Hard minimum centre-to-centre star spacing (px). Placement aims for more; this is what is guaranteed. */
export const minStarSpacing = (fontPx: number): number => Math.max(44, fontPx * 2);

/**
 * Screen area (canvas coordinates) that must stay free of labels and stars.
 * Since 1.5 the window controls and the playback bar sit OUTSIDE the canvas (see `.constellation-canvas` insets in
 * constellation.css), so nothing inside the canvas needs reserving. The hook is kept (zero-size, parked beyond the
 * top-right corner, already excluded by the edge margins) so the layout engine and its rules stay unchanged.
 */
export const closeButtonReservedRect = (width: number): Rect => ({ x: width + 1, y: -1, w: 0, h: 0 });

export interface LayoutCounts {
  /** Line/line crossings between edges that do not share a star. */
  crossings: number;
  /** Pairs of label boxes closer than LABEL_GAP. */
  labelOverlaps: number;
  /** Star cores sitting inside another star's label box. */
  labelStar: number;
  /** (edge, label) pairs where a line runs through a label box. */
  lineThroughLabel: number;
  /** Pairs of stars closer than the minimum spacing. */
  starSpacing: number;
  /** (star, edge) pairs where a line passes within STAR_LINE_CLEARANCE of an unrelated star. */
  starNearLine: number;
  /** Labels/stars outside the canvas safety margin. */
  edge: number;
  /** Labels or stars intruding into the close-button reserved area. */
  reserved: number;
}

export interface LayoutMetrics {
  counts: LayoutCounts;
  /** Nearest-neighbour distance between any two stars (px). Infinity for fewer than two stars. */
  minStarDistance: number;
  /** Per-node blame: how many violations each star is part of (used to pick what to repair). */
  blame: number[];
  /** Weighted total (0 = perfect). */
  cost: number;
  /** Total number of violations. */
  violations: number;
}

/** Cost weights; one violation of any hard kind outweighs every soft preference. */
export const WEIGHTS = {
  crossing: 1000,
  labelOverlap: 1000,
  labelStar: 800,
  lineThroughLabel: 500,
  starSpacing: 1000,
  starNearLine: 300,
  edge: 1200,
  reserved: 1500,
} as const;

export const emptyCounts = (): LayoutCounts => ({
  crossings: 0,
  labelOverlaps: 0,
  labelStar: 0,
  lineThroughLabel: 0,
  starSpacing: 0,
  starNearLine: 0,
  edge: 0,
  reserved: 0,
});

/** True if the label box sticks out of the canvas safety margin. */
export const labelOutside = (r: Rect, w: number, h: number): boolean =>
  r.x < LABEL_EDGE_MARGIN || r.y < LABEL_EDGE_MARGIN || r.x + r.w > w - LABEL_EDGE_MARGIN || r.y + r.h > h - LABEL_EDGE_MARGIN;

export const starOutside = (x: number, y: number, w: number, h: number): boolean =>
  x < STAR_EDGE_MARGIN || y < STAR_EDGE_MARGIN || x > w - STAR_EDGE_MARGIN || y > h - STAR_EDGE_MARGIN;

/** Two label boxes closer than LABEL_GAP (each is grown by half the gap, so the gap between them is LABEL_GAP). */
export const labelsCollide = (a: Rect, b: Rect): boolean =>
  a.x - LABEL_GAP / 2 < b.x + b.w + LABEL_GAP / 2 &&
  a.x + a.w + LABEL_GAP / 2 > b.x - LABEL_GAP / 2 &&
  a.y - LABEL_GAP / 2 < b.y + b.h + LABEL_GAP / 2 &&
  a.y + a.h + LABEL_GAP / 2 > b.y - LABEL_GAP / 2;

export const starInsideLabel = (x: number, y: number, label: Rect): boolean =>
  x >= label.x - STAR_LABEL_CLEARANCE &&
  x <= label.x + label.w + STAR_LABEL_CLEARANCE &&
  y >= label.y - STAR_LABEL_CLEARANCE &&
  y <= label.y + label.h + STAR_LABEL_CLEARANCE;

/** Reused scratch rectangle so the (very hot) line-vs-label test does not allocate. */
const scratchRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
export const edgeHitsLabel = (a: { x: number; y: number }, b: { x: number; y: number }, label: Rect): boolean => {
  scratchRect.x = label.x - 2;
  scratchRect.y = label.y - 2;
  scratchRect.w = label.w + 4;
  scratchRect.h = label.h + 4;
  return segmentIntersectsRect(a, b, scratchRect);
};

/** Measures every collision/spacing rule on a finished layout. Pure; O(n^2). */
export function analyzeLayout(nodes: LayoutNode[], width: number, height: number, opts: { fontPx?: number } = {}): LayoutMetrics {
  const n = nodes.length;
  const minSpacing = minStarSpacing(opts.fontPx ?? 20);
  const reserved = closeButtonReservedRect(width);
  const reservedStar = inflate(reserved, RESERVED_STAR_PAD);
  const counts = emptyCounts();
  const blame = new Array<number>(n).fill(0);
  let minD = Infinity;
  let cost = 0;

  for (let i = 0; i < n; i++) {
    const a = nodes[i];
    if (labelOutside(a.rect, width, height) || starOutside(a.x, a.y, width, height)) {
      counts.edge++;
      blame[i]++;
      cost += WEIGHTS.edge;
    }
    if (rectsOverlap(a.rect, reserved) || pointInRect(a, reservedStar)) {
      counts.reserved++;
      blame[i]++;
      cost += WEIGHTS.reserved;
    }
    for (let j = i + 1; j < n; j++) {
      const b = nodes[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < minD) minD = d;
      if (d < minSpacing) {
        counts.starSpacing++;
        blame[i]++;
        blame[j]++;
        cost += WEIGHTS.starSpacing + (minSpacing - d) * 10;
      }
      if (labelsCollide(a.rect, b.rect)) {
        counts.labelOverlaps++;
        blame[i]++;
        blame[j]++;
        cost += WEIGHTS.labelOverlap;
      }
      if (starInsideLabel(a.x, a.y, b.rect)) {
        counts.labelStar++;
        blame[i]++;
        blame[j]++;
        cost += WEIGHTS.labelStar;
      }
      if (starInsideLabel(b.x, b.y, a.rect)) {
        counts.labelStar++;
        blame[i]++;
        blame[j]++;
        cost += WEIGHTS.labelStar;
      }
    }
  }

  // Edges: child -> parent.
  const edges: number[] = [];
  for (let i = 0; i < n; i++) if (nodes[i].parent !== null) edges.push(i);
  for (let ei = 0; ei < edges.length; ei++) {
    const c1 = edges[ei];
    const p1 = nodes[c1].parent as number;
    const A = nodes[c1];
    const B = nodes[p1];
    for (let fi = ei + 1; fi < edges.length; fi++) {
      const c2 = edges[fi];
      const p2 = nodes[c2].parent as number;
      if (c1 === c2 || c1 === p2 || p1 === c2 || p1 === p2) continue;
      if (segmentsIntersect(A, B, nodes[c2], nodes[p2])) {
        counts.crossings++;
        blame[c1]++;
        blame[c2]++;
        cost += WEIGHTS.crossing;
      }
    }
    for (let k = 0; k < n; k++) {
      if (edgeHitsLabel(A, B, nodes[k].rect)) {
        counts.lineThroughLabel++;
        blame[c1]++;
        blame[k]++;
        cost += WEIGHTS.lineThroughLabel;
      }
      if (k !== c1 && k !== p1 && pointSegmentDistance(nodes[k], A, B) < STAR_LINE_CLEARANCE) {
        counts.starNearLine++;
        blame[c1]++;
        blame[k]++;
        cost += WEIGHTS.starNearLine;
      }
    }
  }

  const violations = Object.values(counts).reduce((s, v) => s + v, 0);
  return { counts, minStarDistance: minD, blame, cost, violations };
}
