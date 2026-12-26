import type { LabelSide, LayoutInput, LayoutNode, Rect } from '../types/constellation';
import { clamp } from './animationEngine';
import { inflate, normalizeAngle, overflow, pointInRect, pointRectDistance, pointSegmentDistance, rectsOverlap, segmentIntersectsRect, segmentsIntersect } from './geometry';
import {
  RESERVED_STAR_PAD,
  STAR_LINE_CLEARANCE,
  WEIGHTS,
  analyzeLayout,
  closeButtonReservedRect,
  edgeHitsLabel,
  labelOutside,
  labelsCollide,
  minStarSpacing,
  starInsideLabel,
  starOutside,
} from './layoutMetrics';
import type { Pt } from './geometry';

export { inflate, pointSegmentDistance, rectsOverlap, segmentIntersectsRect, segmentsIntersect };

/** Deterministic PRNG (mulberry32) so a layout can be reproduced from its seed. */
export class SeededRandom {
  private state: number;
  constructor(seed: number) {
    this.state = seed >>> 0 || 0x9e3779b9;
  }
  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }
}

export const estimateTextWidth = (text: string, fontPx: number): number => text.length * fontPx * 0.72 + 6;

/** Bounding box of a word label relative to its star. Text is centred in this box. */
export function labelRect(x: number, y: number, size: number, side: LabelSide, w: number, h: number): Rect {
  const g = 12 + size * 2.2;
  switch (side) {
    case 'below':
      return { x: x - w / 2, y: y + g, w, h };
    case 'above':
      return { x: x - w / 2, y: y - g - h, w, h };
    case 'right':
      return { x: x + g, y: y - h / 2, w, h };
    default:
      return { x: x - g - w, y: y - h / 2, w, h };
  }
}

const sideOrder = (parent: Pt | null, x: number, y: number): LabelSide[] => {
  if (!parent) return ['below', 'above', 'right', 'left'];
  const vx = parent.x - x;
  const vy = parent.y - y;
  if (Math.abs(vx) > Math.abs(vy) * 1.2) return ['below', 'above', vx > 0 ? 'left' : 'right', vx > 0 ? 'right' : 'left'];
  const away: LabelSide = vy > 0 ? 'above' : 'below';
  const other: LabelSide = vy > 0 ? 'below' : 'above';
  return [away, 'right', 'left', other];
};

const TRIES = 110;
/** A candidate whose score is below this has only soft-preference costs (no rule is broken). */
const GOOD_SCORE = 170;
const SIDES: LabelSide[] = ['below', 'above', 'right', 'left'];

/** Smallest label font ever used: shrinking text further would trade overlap for illegibility. */
export const MIN_FONT_PX = 14;

/** Label font size for a viewport and word count (long sequences get slightly smaller type, never below MIN_FONT_PX). */
export function fontSizeFor(width: number, height: number, wordCount: number): number {
  const base = clamp(Math.min(width, height) * 0.027, 17, 36);
  const scaled = wordCount > 30 ? base * clamp(Math.sqrt(30 / wordCount), 0.72, 1) : base;
  return Math.max(MIN_FONT_PX, scaled);
}

/** Independent layout attempts (the best-scoring one wins). Deterministic: it depends only on the word count. */
export const attemptsFor = (n: number): number => (n <= 12 ? 2 : n <= 80 ? 4 : n <= 110 ? 3 : 1);

/** Beyond this many words the layout is best-effort: bounded work, no guarantee of a violation-free result. */
export const FULL_QUALITY_MAX_WORDS = 110;

/** After at least two attempts, a result with at most this many (minor) violations is accepted to bound the work. */
const GOOD_ENOUGH_VIOLATIONS = 1;

const subSeed = (seed: number, attempt: number): number => (attempt === 0 ? seed : (seed ^ Math.imul(attempt + 1, 0x9e3779b1)) >>> 0);

export interface Env {
  W: number;
  H: number;
  fontPx: number;
  safe: Rect;
  labelSafe: Rect;
  reserved: Rect;
  reservedStar: Rect;
  step: number;
  minStar: number;
  minHard: number;
  baseSize: number;
  labelH: number;
  lw: number[];
  cx: number;
  cy: number;
}

export function makeEnv(input: LayoutInput): Env {
  const { words, width: W, height: H, fontPx, measure } = input;
  const n = words.length;
  const mx = Math.max(W * 0.09, 80);
  const my = Math.max(H * 0.12, 70);
  const safe: Rect = { x: mx, y: my, w: Math.max(50, W - 2 * mx), h: Math.max(50, H - 2 * my) };
  const lmx = Math.max(W * 0.05, 40);
  const lmy = Math.max(H * 0.07, 36);
  const labelSafe: Rect = { x: lmx, y: lmy, w: Math.max(50, W - 2 * lmx), h: Math.max(50, H - 2 * lmy) };
  const reserved = closeButtonReservedRect(W);
  const step = clamp(Math.sqrt((safe.w * safe.h) / n) * 0.85, 110, Math.max(110, Math.min(W * 0.24, 420)));
  const minHard = minStarSpacing(fontPx);
  // Preferred spacing: generous when there is room, relaxing towards the hard minimum when the canvas is crowded.
  const roomy = Math.sqrt((safe.w * safe.h) / n) * 0.62;
  const minStar = clamp(Math.min(Math.max(70, step * 0.62), roomy), minHard, 90);
  return {
    W,
    H,
    fontPx,
    safe,
    labelSafe,
    reserved,
    reservedStar: inflate(reserved, RESERVED_STAR_PAD),
    step,
    minStar,
    minHard,
    baseSize: clamp(Math.min(W, H) * 0.0023, 1.7, 3.4),
    labelH: fontPx * 1.35,
    // A label can never be allowed to be wider than the canvas can host.
    lw: words.map((w) => Math.min(measure(w, fontPx) + 6, W * 0.45)),
    cx: W / 2,
    cy: H / 2,
  };
}

/** One greedy growth pass. Stars are added along a wandering path with occasional branches. */
export function growConstellation(input: LayoutInput, env: Env, seed: number): LayoutNode[] {
  const { words } = input;
  const { W, H, safe, labelSafe, reserved, reservedStar, step, minStar, minHard, baseSize, labelH, lw, cx, cy } = env;
  const n = words.length;
  const rng = new SeededRandom(seed);
  const nodes: LayoutNode[] = [];
  const segs: [number, number][] = [];
  const clearNear = STAR_LINE_CLEARANCE + 14;

  /** Rule-breaking cost of putting a star at (x,y) joined to `pIdx`. Stops early once `limit` is reached. */
  const starScore = (pIdx: number | null, x: number, y: number, limit: number): number => {
    const P = pIdx === null ? null : nodes[pIdx];
    const C: Pt = { x, y };
    let score = (Math.max(0, safe.x - x, x - (safe.x + safe.w)) + Math.max(0, safe.y - y, y - (safe.y + safe.h))) * 8;
    if (pointInRect(C, reservedStar)) score += WEIGHTS.reserved;
    if (P && segmentIntersectsRect(P, C, reserved)) score += 200;
    for (let j = 0; j < nodes.length; j++) {
      const nj = nodes[j];
      const d = Math.hypot(nj.x - x, nj.y - y);
      if (d < minHard) score += WEIGHTS.starSpacing + (minHard - d) * 10;
      else if (d < minStar) score += 120 + (minStar - d) * 4;
      if (starInsideLabel(x, y, nj.rect)) score += WEIGHTS.labelStar;
      if (P) {
        if (j !== pIdx) {
          const ds = pointSegmentDistance(nj, P, C);
          if (ds < clearNear) score += WEIGHTS.starNearLine + (clearNear - ds) * 5;
        }
        if (edgeHitsLabel(P, C, nj.rect)) score += WEIGHTS.lineThroughLabel;
      }
      if (score >= limit) return score;
    }
    for (const [a, b] of segs) {
      if (pointSegmentDistance(C, nodes[a], nodes[b]) < clearNear) score += WEIGHTS.starNearLine;
      if (P && a !== pIdx && b !== pIdx && segmentsIntersect(P, C, nodes[a], nodes[b])) score += WEIGHTS.crossing;
      if (score >= limit) return score;
    }
    return score;
  };

  /** Chooses the least-bad side for the label of a star at (x,y). */
  const bestLabel = (i: number, P: LayoutNode | null, x: number, y: number, size: number) => {
    const C: Pt = { x, y };
    let bestSide: LabelSide = 'below';
    let bestRect = labelRect(x, y, size, 'below', lw[i], labelH);
    let bestPen = Infinity;
    const order = sideOrder(P, x, y);
    for (let k = 0; k < order.length; k++) {
      const side = order[k];
      const r = labelRect(x, y, size, side, lw[i], labelH);
      let pen = k * 6 + overflow(r, labelSafe) * 10;
      if (rectsOverlap(r, reserved)) pen += WEIGHTS.reserved;
      if (labelOutside(r, W, H)) pen += WEIGHTS.edge;
      const r8 = inflate(r, 8);
      for (const nd of nodes) {
        if (labelsCollide(r, nd.rect) || rectsOverlap(r8, nd.rect)) pen += WEIGHTS.labelOverlap;
        if (starInsideLabel(nd.x, nd.y, r)) pen += WEIGHTS.labelStar;
      }
      const ri = inflate(r, 4);
      for (const [a, b] of segs) if (edgeHitsLabel(nodes[a], nodes[b], ri)) pen += WEIGHTS.lineThroughLabel;
      if (P && edgeHitsLabel(P, C, ri)) pen += WEIGHTS.lineThroughLabel;
      if (pen < bestPen) {
        bestPen = pen;
        bestSide = side;
        bestRect = r;
      }
      if (pen <= k * 6 + 1e-9) break; // a perfect side was found; no need to look further
    }
    return { pen: bestPen, side: bestSide, rect: bestRect };
  };

  type Best = { score: number; side: LabelSide; rect: Rect; x: number; y: number; parent: number };

  /** Scores one candidate fully; returns null if it cannot beat `bound`. */
  const evaluate = (i: number, parent: number, x: number, y: number, size: number, extra: number, bound: number): Best | null => {
    const ss = starScore(parent, x, y, bound - extra);
    if (ss + extra >= bound) return null;
    const lab = bestLabel(i, nodes[parent], x, y, size);
    const total = ss + extra + lab.pen;
    return total < bound ? { score: total, side: lab.side, rect: lab.rect, x, y, parent } : null;
  };

  for (let i = 0; i < n; i++) {
    const size = baseSize * (i % 4 === 1 ? rng.range(1.25, 1.55) : rng.range(0.85, 1.2));
    const glow = rng.range(0.75, 1);

    if (i === 0) {
      const spread = n <= 14;
      let x = spread ? cx - safe.w * 0.32 : cx + rng.range(-0.2, 0.2) * safe.w * 0.5;
      const y = cy + rng.range(-0.15, 0.15) * safe.h * (spread ? 1 : 0.5);
      x = clamp(x, safe.x, safe.x + safe.w);
      const lab = bestLabel(0, null, x, y, size);
      nodes.push({ x, y, size, glow, parent: null, side: lab.side, rect: lab.rect });
      continue;
    }

    const primary = i >= 3 && rng.next() < 0.26 ? i - 2 - Math.floor(rng.next() * 2) : i - 1;
    let best: Best | null = null;
    const consider = (c: Best | null): void => {
      if (c && (!best || c.score < best.score)) best = c;
    };

    const search = (parent: number, distMul: number, tries: number): void => {
      const p = nodes[parent];
      const gp = p.parent !== null ? nodes[p.parent] : null;
      const heading = gp ? Math.atan2(p.y - gp.y, p.x - gp.x) : Math.atan2(cy - p.y, cx - p.x) + rng.range(-0.5, 0.5);
      for (let t = 0; t < tries; t++) {
        const wide = t % 10 >= 7;
        const ang = wide ? rng.range(-Math.PI, Math.PI) : heading + rng.range(-1.3, 1.3);
        const dist = step * distMul * rng.range(0.75, 1.3);
        const x = p.x + Math.cos(ang) * dist;
        const y = p.y + Math.sin(ang) * dist;
        let extra = (Math.abs(dist - step) / step) * 30;
        if (gp && parent === i - 1) extra += (Math.abs(normalizeAngle(ang - heading)) / Math.PI) * 28;
        extra += (Math.hypot(x - cx, y - cy) / (0.5 * W)) * 14;
        consider(evaluate(i, parent, x, y, size, extra, best ? (best as Best).score : Infinity));
      }
    };

    /** Looks for roomy spots anywhere on the canvas and links them to the nearest earlier stars. */
    const openSpace = (): void => {
      const samples: { x: number; y: number; clear: number }[] = [];
      for (let s = 0; s < 56; s++) {
        const x = rng.range(safe.x, safe.x + safe.w);
        const y = rng.range(safe.y, safe.y + safe.h);
        if (pointInRect({ x, y }, reservedStar)) continue;
        let clear = Infinity;
        for (const nd of nodes) clear = Math.min(clear, Math.hypot(nd.x - x, nd.y - y), pointRectDistance({ x, y }, nd.rect) * 1.3);
        samples.push({ x, y, clear });
      }
      samples.sort((a, b) => b.clear - a.clear);
      for (const smp of samples.slice(0, 10)) {
        const near = nodes
          .map((nd, idx) => ({ idx, d: Math.hypot(nd.x - smp.x, nd.y - smp.y) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 4);
        for (const { idx, d } of near) {
          if (d > step * 2.6) continue;
          const extra = Math.max(0, d - step * 1.5) * 0.5 + 25;
          consider(evaluate(i, idx, smp.x, smp.y, size, extra, best ? (best as Best).score : Infinity));
        }
      }
    };

    search(primary, 1, TRIES);
    if (!best || (best as Best).score > GOOD_SCORE) openSpace();
    if (!best || (best as Best).score > GOOD_SCORE) {
      const parents = [primary, i - 1, i - 2, i - 3, i - 4].filter((p, k, arr) => p >= 0 && arr.indexOf(p) === k);
      outer: for (const mul of [1, 1.5, 2.2]) {
        for (const pc of parents) {
          search(pc, mul, 36);
          if (best && (best as Best).score <= GOOD_SCORE) break outer;
        }
      }
    }
    if (!best) {
      // Everything was pruned (cannot happen with an infinite bound, but stay safe): stack next to the previous star.
      const p = nodes[i - 1];
      const x = clamp(p.x + step, safe.x, safe.x + safe.w);
      const y = clamp(p.y, safe.y, safe.y + safe.h);
      const lab = bestLabel(i, p, x, y, size);
      best = { score: Infinity, side: lab.side, rect: lab.rect, x, y, parent: i - 1 };
    }
    const b = best as Best;
    nodes.push({ x: b.x, y: b.y, size, glow, parent: b.parent, side: b.side, rect: b.rect });
    segs.push([b.parent, i]);
  }
  return nodes;
}

/** Gently enlarges small constellations (uniform scale keeps topology), then centres them and refreshes label boxes. */
export function fitAndCentre(nodes: LayoutNode[], env: Env, lw: number[]): void {
  const { labelSafe, labelH, cx, cy } = env;
  const bounds = () => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const nd of nodes) {
      minX = Math.min(minX, nd.x, nd.rect.x);
      minY = Math.min(minY, nd.y, nd.rect.y);
      maxX = Math.max(maxX, nd.x, nd.rect.x + nd.rect.w);
      maxY = Math.max(maxY, nd.y, nd.rect.y + nd.rect.h);
    }
    return { minX, minY, maxX, maxY };
  };
  const b0 = bounds();
  const fit = Math.min((labelSafe.w * 0.94) / (b0.maxX - b0.minX), (labelSafe.h * 0.94) / (b0.maxY - b0.minY));
  const s = clamp(fit, 1, 1.4);
  const ox = (b0.minX + b0.maxX) / 2;
  const oy = (b0.minY + b0.maxY) / 2;
  nodes.forEach((nd, i) => {
    nd.x = ox + (nd.x - ox) * s;
    nd.y = oy + (nd.y - oy) * s;
    nd.rect = labelRect(nd.x, nd.y, nd.size, nd.side, lw[i], labelH);
  });
  const b1 = bounds();
  const dx = cx - (b1.minX + b1.maxX) / 2;
  const dy = cy - (b1.minY + b1.maxY) / 2;
  nodes.forEach((nd, i) => {
    nd.x += dx;
    nd.y += dy;
    nd.rect = labelRect(nd.x, nd.y, nd.size, nd.side, lw[i], labelH);
  });
}

/**
 * Local-search repair. Finds the stars involved in rule violations and tries to fix each by switching its
 * label side or moving it (optionally re-linking it to a nearer earlier star). A move is kept only if the
 * cost of everything touching that star drops, so the layout can only get better.
 */
export function repairLayout(nodes: LayoutNode[], env: Env, rng: SeededRandom, maxRounds = 10): void {
  const n = nodes.length;
  const { W, H, safe, reserved, reservedStar, step, minHard, minStar, labelH, lw, fontPx } = env;
  const maxLink = step * 2.6;
  const minLink = minHard;
  const children: number[][] = Array.from({ length: n }, () => []);
  nodes.forEach((nd, i) => nd.parent !== null && children[nd.parent].push(i));

  const placeLabel = (k: number, side: LabelSide): void => {
    const nd = nodes[k];
    nd.side = side;
    nd.rect = labelRect(nd.x, nd.y, nd.size, side, lw[k], labelH);
  };

  const incidentOf = (k: number): number[] => {
    const inc: number[] = children[k].slice();
    if (nodes[k].parent !== null) inc.push(k);
    return inc;
  };

  /** Cost of the rules that depend on where star k IS (not on which side its label is on). */
  const starPart = (k: number): number => {
    const nk = nodes[k];
    let c = 0;
    if (starOutside(nk.x, nk.y, W, H)) c += WEIGHTS.edge;
    if (pointInRect(nk, reservedStar)) c += WEIGHTS.reserved;
    c += (Math.max(0, safe.x - nk.x, nk.x - (safe.x + safe.w)) + Math.max(0, safe.y - nk.y, nk.y - (safe.y + safe.h))) * 2;
    for (let j = 0; j < n; j++) {
      if (j === k) continue;
      const nj = nodes[j];
      const d = Math.hypot(nj.x - nk.x, nj.y - nk.y);
      if (d < minHard) c += WEIGHTS.starSpacing + (minHard - d) * 10;
      else if (d < minStar) c += (minStar - d) * 1.5;
      if (starInsideLabel(nk.x, nk.y, nj.rect)) c += WEIGHTS.labelStar;
    }
    for (const ec of incidentOf(k)) {
      const ep = nodes[ec].parent as number;
      const A = nodes[ec];
      const B = nodes[ep];
      const len = Math.hypot(A.x - B.x, A.y - B.y);
      if (len > maxLink) c += (len - maxLink) * 3;
      if (len < minLink) c += (minLink - len) * 3;
      for (let m = 0; m < n; m++) {
        const mp = nodes[m].parent;
        if (mp === null) continue;
        if (!(ec === m || ec === mp || ep === m || ep === mp) && segmentsIntersect(A, B, nodes[m], nodes[mp])) c += WEIGHTS.crossing;
      }
      for (let j = 0; j < n; j++) {
        if (j !== k && edgeHitsLabel(A, B, nodes[j].rect)) c += WEIGHTS.lineThroughLabel;
        if (j !== ec && j !== ep && pointSegmentDistance(nodes[j], A, B) < STAR_LINE_CLEARANCE) c += WEIGHTS.starNearLine;
      }
    }
    for (let m = 0; m < n; m++) {
      const mp = nodes[m].parent;
      if (mp === null || m === k || mp === k) continue;
      if (pointSegmentDistance(nk, nodes[m], nodes[mp]) < STAR_LINE_CLEARANCE) c += WEIGHTS.starNearLine;
    }
    return c;
  };

  /** Cost of the rules that depend on the label box of star k. */
  const labelPart = (k: number): number => {
    const nk = nodes[k];
    let c = 0;
    if (labelOutside(nk.rect, W, H)) c += WEIGHTS.edge;
    if (rectsOverlap(nk.rect, reserved)) c += WEIGHTS.reserved;
    for (let j = 0; j < n; j++) {
      if (j === k) continue;
      const nj = nodes[j];
      if (labelsCollide(nk.rect, nj.rect)) c += WEIGHTS.labelOverlap;
      if (starInsideLabel(nj.x, nj.y, nk.rect)) c += WEIGHTS.labelStar;
    }
    for (let m = 0; m < n; m++) {
      const mp = nodes[m].parent;
      if (mp !== null && edgeHitsLabel(nodes[m], nodes[mp], nk.rect)) c += WEIGHTS.lineThroughLabel;
    }
    return c;
  };

  const nearestEarlier = (k: number, x: number, y: number, count: number): number[] =>
    nodes
      .slice(0, k)
      .map((nd, idx) => ({ idx, d: Math.hypot(nd.x - x, nd.y - y) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, count)
      .map((e) => e.idx);

  const tryFix = (k: number): void => {
    const nk = nodes[k];
    const orig = { x: nk.x, y: nk.y, side: nk.side, parent: nk.parent };
    const setParent = (p: number | null): void => {
      if (nk.parent === p) return;
      if (nk.parent !== null) children[nk.parent] = children[nk.parent].filter((c) => c !== k);
      nk.parent = p;
      if (p !== null) children[p].push(k);
    };
    const bestSideHere = (): { side: LabelSide; label: number } => {
      let bestSide = nk.side;
      let bestLabel = Infinity;
      for (const side of SIDES) {
        placeLabel(k, side);
        const lc = labelPart(k) + (side === orig.side ? 0 : 0.5);
        if (lc < bestLabel) {
          bestLabel = lc;
          bestSide = side;
        }
      }
      return { side: bestSide, label: bestLabel };
    };
    const base = bestSideHere();
    let best = { cost: starPart(k) + base.label, x: orig.x, y: orig.y, side: base.side, parent: orig.parent };
    const originalCost = best.cost;
    if (best.cost > 0.5) {
      for (let t = 0; t < 70 && best.cost > 0.5; t++) {
        let x: number;
        let y: number;
        if (t % 5 < 3) {
          const ang = rng.range(0, Math.PI * 2);
          const r = rng.range(20, step * 0.9);
          x = orig.x + Math.cos(ang) * r;
          y = orig.y + Math.sin(ang) * r;
        } else {
          x = rng.range(safe.x, safe.x + safe.w);
          y = rng.range(safe.y, safe.y + safe.h);
        }
        // Cheap pre-filters: skip spots that already break a hard star rule.
        if (starOutside(x, y, W, H) || pointInRect({ x, y }, reservedStar)) continue;
        let tooClose = false;
        for (let j = 0; j < n; j++) {
          if (j !== k && Math.hypot(nodes[j].x - x, nodes[j].y - y) < minHard) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;
        const parents: (number | null)[] = k === 0 ? [null] : [orig.parent, ...nearestEarlier(k, x, y, 1).filter((p) => p !== orig.parent)];
        for (const p of parents) {
          nk.x = x;
          nk.y = y;
          setParent(p);
          const sp = starPart(k);
          if (sp >= best.cost) continue;
          const lab = bestSideHere();
          if (sp + lab.label < best.cost - 0.5) best = { cost: sp + lab.label, x, y, side: lab.side, parent: p };
        }
      }
    }
    nk.x = best.x;
    nk.y = best.y;
    setParent(best.parent);
    placeLabel(k, best.side);
    // `originalCost` is kept for readability of the acceptance rule: we only ever move to a strictly cheaper state.
    void originalCost;
  };

  let lastCost = Infinity;
  let stalled = 0;
  for (let round = 0; round < maxRounds; round++) {
    const m = analyzeLayout(nodes, W, H, { fontPx });
    if (m.violations === 0) break;
    stalled = m.cost >= lastCost - 0.5 ? stalled + 1 : 0;
    if (stalled >= 2) break;
    lastCost = Math.min(lastCost, m.cost);
    const offenders = m.blame
      .map((b, i) => ({ b, i }))
      .filter((e) => e.b > 0)
      .sort((a, b) => b.b - a.b)
      .slice(0, 40);
    for (const { i } of offenders) tryFix(i);
  }
}

/**
 * Organic constellation layout. Stars are placed one after another along a wandering path
 * (with occasional branches). Every candidate position is scored against hard rules (star spacing,
 * label overlap, lines through labels/stars, line crossings, canvas edges, close-button area) and soft
 * preferences (smooth turns, link length, centring). Several independent attempts are made, each is
 * polished by a local-search repair pass, and the best result is returned.
 * Pure function of its input, deterministic for a given seed.
 */
export function layoutConstellation(input: LayoutInput): LayoutNode[] {
  const { words, width: W, height: H, fontPx, seed } = input;
  const n = words.length;
  if (n === 0 || W <= 0 || H <= 0) return [];

  const env = makeEnv(input);
  const attempts = Math.max(1, Math.min(input.attempts ?? attemptsFor(n), 12));
  let best: { nodes: LayoutNode[]; cost: number } | null = null;
  for (let a = 0; a < attempts; a++) {
    const s = subSeed(seed, a);
    const nodes = growConstellation(input, env, s);
    fitAndCentre(nodes, env, env.lw);
    repairLayout(nodes, env, new SeededRandom(s ^ 0x5bd1e995), n > FULL_QUALITY_MAX_WORDS ? 4 : 10);
    const m = analyzeLayout(nodes, W, H, { fontPx });
    if (!best || m.cost < best.cost) best = { nodes, cost: m.cost };
    if (m.violations === 0 || (a >= 1 && m.violations <= GOOD_ENOUGH_VIOLATIONS)) break;
  }
  return (best as { nodes: LayoutNode[] }).nodes;
}

/** Safe, always-valid golden-angle spiral used if the organic layout ever yields invalid coordinates. */
export function fallbackLayout(input: LayoutInput): LayoutNode[] {
  const { words, width: W, height: H, fontPx, measure } = input;
  const n = words.length;
  const labelH = fontPx * 1.35;
  const spacing = Math.max(60, Math.min(W, H) * 0.12);
  const nodes: LayoutNode[] = [];
  for (let i = 0; i < n; i++) {
    const r = spacing * Math.sqrt(i + 0.6);
    const a = i * 2.399963;
    const x = clamp(W / 2 + Math.cos(a) * r * 1.5, W * 0.1, W * 0.9);
    const y = clamp(H / 2 + Math.sin(a) * r * 0.95, H * 0.12, H * 0.82);
    const size = 2.2;
    nodes.push({
      x,
      y,
      size,
      glow: 0.9,
      parent: i === 0 ? null : i - 1,
      side: 'below',
      rect: labelRect(x, y, size, 'below', measure(words[i], fontPx) + 6, labelH),
    });
  }
  return nodes;
}
