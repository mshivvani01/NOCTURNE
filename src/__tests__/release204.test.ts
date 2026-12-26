import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = (f: string): string => readFileSync(path.resolve(__dirname, '../..', f), 'utf8');

describe('2.0.4 dialog focus handling (wiring; runtime behaviour is checked by scripts/smoke-a11y.cjs)', () => {
  it.each(['SettingsPanel', 'LibraryPanel', 'LyricsImportPanel', 'DiagnosticsPanel'])('%s is a labelled modal dialog that uses useDialogFocus', (name) => {
    const src = read(`src/components/${name}.tsx`);
    expect(src).toMatch(/role="dialog" aria-modal="true" aria-label="[^"]+" ref=\{dialogRef\} tabIndex=\{-1\}/);
    expect(src).toMatch(/useDialogFocus\(dialogRef\)/);
  });
  it('the hook traps Tab, focuses on open and restores focus on close', () => {
    const src = read('src/hooks/useDialogFocus.ts');
    expect(src).toMatch(/key !== 'Tab'/);
    expect(src).toMatch(/opener\.focus/);
    expect(src).toMatch(/removeEventListener\('keydown'/);
  });
});

describe('2.0.4 release hygiene', () => {
  it('declares the runtime smoke scripts and they exist', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string; scripts: Record<string, string> };
    expect(pkg.version).toMatch(/^[2-6]\.\d+\.\d+$/); // any 2.x/3.x (3.0.0: exact version asserted in release300.test.ts); recoveryUi210.test checks the exact version
    for (const k of ['smoke:electron', 'smoke:escape', 'smoke:a11y']) {
      expect(pkg.scripts[k]).toBeTruthy();
      expect(() => read(pkg.scripts[k]!.replace('node ', ''))).not.toThrow();
    }
  });
  it('the escape smoke test uses real OS key events (CDP keys bypass before-input-event)', () => {
    expect(read('scripts/smoke-escape.cjs')).toMatch(/xdotool/);
  });
  it('smoke whitelist includes every preload bridge function', () => {
    const preload = read('electron/preload.ts');
    const keys = [...(/Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(preload)?.[1] ?? '').matchAll(/^[ ]{2}(\w+):/gm)].map((m) => m[1]).sort().join();
    expect(read('scripts/smoke-electron.cjs')).toContain(keys);
  });
});
