import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (p: string): string => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

describe('2.1.0 recovery UI wiring (source-level; the UI has NOT been rendered in a real window)', () => {
  const panel = read('src/components/LibraryPanel.tsx');
  const flow = read('src/components/LibraryRecovery.tsx');
  it('Restore backup no longer merges before the user has seen a preview', () => {
    expect(panel).not.toMatch(/library\.importJson\(/);
    expect(panel).toMatch(/setRecovery\(\{ initial: \{ kind: 'file', text: res\.text \} \}\)/);
  });
  it('the recovery view only merges from an explicit confirm action, after a preview', () => {
    expect(flow.match(/library\.mergeFrom\(/g)).toHaveLength(1);
    expect(flow).toMatch(/library\.previewRecovery\(/);
    expect(flow).toMatch(/const confirm = \(\): void =>/);
    expect(flow).toMatch(/onClick=\{confirm\}/);
  });
  it('Escape steps back and never applies a recovery', () => {
    const block = flow.slice(flow.indexOf('useEscapeLayer(true'), flow.indexOf('const confirm'));
    expect(block).not.toMatch(/mergeFrom|confirm\(/);
    expect(panel).toMatch(/useEscapeLayer\(recovery === null && \(/);
  });
  it('the Library offers the recovery entry point only when a set-aside copy exists, and results are announced', () => {
    expect(panel).toMatch(/disabled=\{library\.listBackups\(\)\.length === 0\}/);
    expect(flow).toMatch(/role=\{result\.error \? 'alert' : 'status'\}/);
  });
  it('never removes a set-aside copy', () => {
    expect(flow).not.toMatch(/removeItem|forget|discard/i);
  });
});

describe('2.1.0 release hygiene', () => {
  it('package.json and the lockfile say 2.1.0 and the current docs reference it', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect(pkg.version).toMatch(/^[2-6]\.\d+\.\d+$/); // exact version asserted in release220.test.ts
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages['']?.version).toBe(pkg.version);
    for (const f of ['README.md', 'INSTALL.md', 'CHANGELOG.md']) expect(read(f)).toContain(pkg.version);
  });
});
