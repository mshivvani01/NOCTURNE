import { describe, expect, it } from 'vitest';
import { advance, clamp, easeOutBack, easeOutCubic } from '../animationEngine';
import { ConstellationEngine, RELAYOUT_DEBOUNCE_MS } from '../constellationEngine';
import { estimateTextWidth } from '../positioningEngine';

const make = (n = 10) => {
  const e = new ConstellationEngine(estimateTextWidth);
  e.setWords(Array.from({ length: n }, (_, i) => `w${i}`));
  e.resize(1920, 1080);
  return e;
};

describe('animation helpers', () => {
  it('clamp / advance / easings stay in range', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(advance(0.9, 1000, 100)).toBe(1);
    expect(advance(0.2, 10, 0)).toBe(1);
    for (const t of [-1, 0, 0.3, 1, 2]) {
      expect(easeOutCubic(t)).toBeGreaterThanOrEqual(0);
      expect(easeOutCubic(t)).toBeLessThanOrEqual(1);
      expect(Number.isFinite(easeOutBack(t))).toBe(true);
    }
  });
});

describe('ConstellationEngine state', () => {
  it('lays out every star inside the canvas', () => {
    const e = make(20);
    for (const s of e.stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(1);
      expect(s.y).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(1);
    }
    expect(e.stars[0].connection.parentIndex).toBeNull();
  });
  it('reveals stars one at a time and ignores bad indices / repeats', () => {
    const e = make(5);
    e.reveal(0);
    e.reveal(0);
    e.reveal(99);
    e.reveal(-1);
    expect(e.stars.filter((s) => s.visible)).toHaveLength(1);
  });
  it('animates to a settled state, and reset hides everything again', () => {
    const e = make(4);
    e.reveal(0);
    e.reveal(1);
    expect(e.isSettled()).toBe(false);
    for (let i = 0; i < 400; i++) e.update(16);
    expect(e.isSettled()).toBe(true);
    expect(e.stars[1].connection.progress).toBe(1);
    e.reset(false);
    expect(e.stars.every((s) => !s.visible && s.progress === 0 && s.labelProgress === 0)).toBe(true);
  });
  it('fadeOut reaches zero and stops', () => {
    const e = make(3);
    e.reveal(0);
    e.fadeOut(500);
    expect(e.isSettled()).toBe(false);
    for (let i = 0; i < 250; i++) e.update(16);
    // Fade finished; settled again once the star finished emerging.
    expect(e.isSettled()).toBe(true);
  });
  it('keeps reveal state across a resize and re-lays-out after the debounce', () => {
    const e = make(12);
    e.reveal(0);
    e.reveal(1);
    for (let i = 0; i < 100; i++) e.update(16);
    const before = e.stars.map((s) => ({ x: s.x, y: s.y }));
    e.resize(1280, 720);
    // Immediately after a resize the stars keep their normalised positions (no jump).
    expect(e.stars.map((s) => ({ x: s.x, y: s.y }))).toEqual(before);
    expect(e.isSettled()).toBe(false); // layout pending
    e.update(RELAYOUT_DEBOUNCE_MS + 1);
    expect(e.isSettled()).toBe(true);
    expect(e.stars[0].visible && e.stars[1].visible && !e.stars[2].visible).toBe(true);
    expect(e.stars[1].connection.progress).toBe(1);
    for (const s of e.stars) {
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x).toBeLessThanOrEqual(1);
    }
  });
  it('coalesces a burst of resizes into one layout', () => {
    const e = make(12);
    for (let w = 1900; w > 1500; w -= 20) e.resize(w, 1000);
    e.flushLayout();
    expect(e.stars.every((s) => Number.isFinite(s.x) && Number.isFinite(s.y))).toBe(true);
  });
  it('handles an empty word list and zero-size canvas without throwing', () => {
    const e = new ConstellationEngine(estimateTextWidth);
    e.setWords([]);
    e.resize(0, 0);
    e.update(16);
    expect(e.isSettled()).toBe(true);
  });
});
