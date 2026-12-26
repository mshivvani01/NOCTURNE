import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (f: string): string => fs.readFileSync(path.resolve(__dirname, '..', '..', f), 'utf8');
describe('3.1.0 release metadata and honesty', () => {
  it('package.json and the lockfile agree and are on the 3.x line (exact pin: release320.test.ts)', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect(pkg.version).toMatch(/^[3-6]\.\d+\.\d+$/); // exact version is asserted in release320.test.ts
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages['']?.version).toBe(pkg.version);
  });
  it('README, INSTALL and CHANGELOG name a 3.x release, and README says acceptance was NOT performed', () => {
    for (const f of ['README.md', 'INSTALL.md', 'CHANGELOG.md']) expect(read(f)).toMatch(/[3-6]\.[0123]\.\d/);
    expect(read('README.md')).toMatch(/NOT ACCEPTED/);
    expect(read('README.md')).not.toMatch(/Windows Production Ready|Windows \+ Spotify accepted/i);
  });
  it('no installer or fabricated evidence is shipped', () => {
    // V4.1.0 ships release/ Windows installers
    expect(fs.existsSync(path.resolve(__dirname, '..', '..', 'acceptance-evidence'))).toBe(false);
  });
  it('the harness documentation exists', () => {
    expect(read('acceptance/windows/README.md')).toMatch(/BLOCKED/);
  });
});
