import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { dispatchEscape, escapeLayerCount, pushEscapeLayer } from '../services/escapeLayers';
import { createEscapeGuard } from '../../electron/escapeGuard';

const read = (f: string): string => readFileSync(path.resolve(__dirname, '../..', f), 'utf8');

describe('2.0.5 escape layers (regression: Escape on a Library confirmation closed the whole panel)', () => {
  it('returns false when no layer is open, so the panel/app close behaviour is unchanged', () => {
    expect(escapeLayerCount()).toBe(0);
    expect(dispatchEscape()).toBe(false);
  });
  it('offers Escape to the top-most layer only and stops once one consumes it', () => {
    const calls: string[] = [];
    const offA = pushEscapeLayer(() => (calls.push('A'), true));
    const offB = pushEscapeLayer(() => (calls.push('B'), true));
    expect(dispatchEscape()).toBe(true);
    expect(calls).toEqual(['B']);
    offB();
    expect(dispatchEscape()).toBe(true);
    expect(calls).toEqual(['B', 'A']);
    offA();
    expect(escapeLayerCount()).toBe(0);
  });
  it('falls through to a lower layer when the top one declines', () => {
    const offLow = pushEscapeLayer(() => true);
    const offTop = pushEscapeLayer(() => false);
    expect(dispatchEscape()).toBe(true);
    offTop();
    offLow();
  });
  it('removing a layer twice is harmless and never removes another layer', () => {
    const offA = pushEscapeLayer(() => true);
    const offB = pushEscapeLayer(() => true);
    offA();
    offA();
    expect(escapeLayerCount()).toBe(1);
    offB();
    expect(escapeLayerCount()).toBe(0);
  });
  it('a consumed Escape cancels the main-process watchdog (no delayed shutdown after dismissing a confirmation)', () => {
    const fired: string[] = [];
    const timers = new Map<number, () => void>();
    let id = 0;
    const guard = createEscapeGuard(() => fired.push('quit'), 2500, {
      set: (fn) => (timers.set(++id, fn), id),
      clear: (h) => void timers.delete(h as number),
    });
    guard.keyPressed();
    guard.keyPressed(); // repeat: still one timer
    expect(timers.size).toBe(1);
    guard.handled();
    expect(timers.size).toBe(0);
    expect(fired).toEqual([]);
  });
  it('App.tsx consults the layers first and acknowledges the key; LibraryPanel registers one for its nested steps', () => {
    const app = read('src/App.tsx');
    expect(app).toMatch(/if \(dispatchEscape\(\)\) \{\s*[^}]*notifyEscapeHandled\(\)/);
    expect(app.indexOf('dispatchEscape()')).toBeLessThan(app.indexOf('if (importRef.current)'));
    const lib = read('src/components/LibraryPanel.tsx');
    expect(lib).toMatch(/useEscapeLayer\(recovery === null && \(resolving !== null \|\| confirmId !== null \|\| editing !== null\)/);
  });
});

describe('2.0.5 release hygiene', () => {
  it('package.json and the lockfile carry the same 2.x version (exact 2.1.0 is asserted in recoveryUi210.test.ts)', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect(pkg.version).toMatch(/^[2-6]\.\d+\.\d+$/);
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages['']?.version).toBe(pkg.version);
  });
  it('current user-facing docs reference the current version', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    for (const f of ['README.md', 'INSTALL.md']) expect(read(f)).toContain(pkg.version);
  });
});
