import type { Rect } from '../types/constellation';
import { clamp } from './animationEngine';

/** Pure 2-D geometry helpers shared by the layout optimiser and the layout metrics (and their tests). */
export interface Pt {
  x: number;
  y: number;
}

const cross = (ax: number, ay: number, bx: number, by: number): number => ax * by - ay * bx;

export function segmentsIntersect(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const d1 = cross(b.x - a.x, b.y - a.y, c.x - a.x, c.y - a.y);
  const d2 = cross(b.x - a.x, b.y - a.y, d.x - a.x, d.y - a.y);
  const d3 = cross(d.x - c.x, d.y - c.y, a.x - c.x, a.y - c.y);
  const d4 = cross(d.x - c.x, d.y - c.y, b.x - c.x, b.y - c.y);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

export function pointSegmentDistance(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / l2, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** Liang–Barsky segment/rectangle test (allocation-free; it is called millions of times by the layout optimiser). */
export function segmentIntersectsRect(a: Pt, b: Pt, r: Rect): boolean {
  const rx1 = r.x + r.w;
  const ry1 = r.y + r.h;
  // Cheap reject: segment entirely on one side of the rectangle.
  if ((a.x < r.x && b.x < r.x) || (a.x > rx1 && b.x > rx1) || (a.y < r.y && b.y < r.y) || (a.y > ry1 && b.y > ry1)) return false;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let t0 = 0;
  let t1 = 1;
  // left, right, top, bottom
  for (let side = 0; side < 4; side++) {
    let p: number;
    let q: number;
    if (side === 0) {
      p = -dx;
      q = a.x - r.x;
    } else if (side === 1) {
      p = dx;
      q = rx1 - a.x;
    } else if (side === 2) {
      p = -dy;
      q = a.y - r.y;
    } else {
      p = dy;
      q = ry1 - a.y;
    }
    if (p === 0) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return true;
}

export const rectsOverlap = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export const inflate = (r: Rect, p: number): Rect => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });

export const pointInRect = (p: Pt, r: Rect): boolean => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

/** Total pixels by which `r` sticks out of `bounds`. */
export const overflow = (r: Rect, bounds: Rect): number =>
  Math.max(0, bounds.x - r.x) +
  Math.max(0, r.x + r.w - (bounds.x + bounds.w)) +
  Math.max(0, bounds.y - r.y) +
  Math.max(0, r.y + r.h - (bounds.y + bounds.h));

export const normalizeAngle = (a: number): number => ((((a + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;


/** Distance from a point to a rectangle (0 when inside). */
export const pointRectDistance = (p: Pt, r: Rect): number => {
  const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w));
  const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h));
  return Math.hypot(dx, dy);
};
