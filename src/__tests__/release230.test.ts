import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { focusableIn } from '../hooks/useDialogFocus';

// Vitest runs in the node environment (no DOM), so focusableIn is exercised with a minimal element stand-in that implements
// only what it uses. The real rendered behaviour is checked by scripts/smoke-recovery.cjs (real Electron).
class Fake {
  parentElement: Fake | null = null;
  children: Fake[] = [];
  constructor(public name: string, private attrs: Record<string, string> = {}, public focusable = false) {}
  add(c: Fake): Fake { c.parentElement = this; this.children.push(c); return this; }
  hasAttribute(a: string): boolean { return a in this.attrs; }
  getAttribute(a: string): string | null { return this.attrs[a] ?? null; }
  querySelectorAll(): Fake[] { return this.children.flatMap((c) => [...(c.focusable ? [c] : []), ...c.querySelectorAll()]); }
}
const asEl = (f: Fake): HTMLElement => f as unknown as HTMLElement;

describe('2.3.0 NOC-230-01: focus trap ignores controls inside a hidden ancestor', () => {
  it('a control inside <div hidden> is not focusable, so the trap\'s "last" control is the visible one', () => {
    const root = new Fake('dialog');
    const visible = new Fake('cancel', {}, true);
    const hiddenWrap = new Fake('hidden-wrap', { hidden: '' });
    const hiddenClose = new Fake('close', {}, true);
    root.add(new Fake('view').add(visible)).add(hiddenWrap.add(hiddenClose));
    expect(focusableIn(asEl(root)).map((e) => (e as unknown as Fake).name)).toEqual(['cancel']);
  });
  it('aria-hidden ancestors are excluded too; own hidden is still excluded; ordinary controls are kept', () => {
    const root = new Fake('dialog');
    root.add(new Fake('a', {}, true)).add(new Fake('ah', { 'aria-hidden': 'true' }).add(new Fake('b', {}, true))).add(new Fake('c', { hidden: '' }, true)).add(new Fake('d', {}, true));
    expect(focusableIn(asEl(root)).map((e) => (e as unknown as Fake).name)).toEqual(['a', 'd']);
  });
});

describe('2.3.0 NOC-230-02: focus is managed across recovery steps (source-level; rendered check in smoke-recovery.cjs)', () => {
  const read = (f: string): string => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
  it('each recovery step container is focusable and receives focus when the step changes', () => {
    const src = read('src/components/LibraryRecovery.tsx');
    expect(src.match(/ref=\{viewRef\} tabIndex=\{-1\}/g)?.length).toBe(4);
    expect(src).toMatch(/viewRef\.current\?\.focus/);
  });
  it('closing recovery returns focus to the Recover button (or the dialog)', () => {
    const src = read('src/components/LibraryPanel.tsx');
    expect(src).toContain('ref={recoverBtnRef}');
    expect(src).toMatch(/recoverBtnRef\.current/);
  });
  it('package.json is a 2.3.0+ release (3.0.0 asserted exactly in release300.test.ts) and has the smoke:recovery script', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string; scripts: Record<string, string> };
    expect(pkg.version).toMatch(/^(2\.3\.\d+|[3-6]\.\d+\.\d+)$/);
    expect(pkg.scripts['smoke:recovery']).toBe('node scripts/smoke-recovery.cjs');
  });
});
