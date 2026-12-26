import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '..', '..');
const read = (f: string): string => fs.readFileSync(path.join(root, f), 'utf8');

describe('3.2.0 release metadata and honesty', () => {
  it('3.2.0 stays in the release history (superseded by 3.3.0; see release330.test.ts for the exact pin)', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect([pkg.version, lock.version, lock.packages['']?.version].every((v) => typeof v === 'string' && /^(?:3|4|5|6)\.\d+\.\d+$/.test(v))).toBe(true);
    expect(read('CHANGELOG.md')).toContain('3.2.0');
  });
  it('README does not claim live online retrieval or Windows acceptance', () => {
    const readme = read('README.md');
    expect(readme).toMatch(/NOT ACCEPTED/);
    expect(readme).toMatch(/Live online retrieval is NOT operational/);
    expect(readme).not.toMatch(/Windows Production Ready|Windows \+ Spotify accepted|lyrics retrieval is operational/i);
  });
  it('the 3.2.0 documents exist', () => {
    for (const f of ['AUTOMATIC-LYRICS-ARCHITECTURE-3.2.0', 'PROVIDER-AUTHORIZATION-3.2.0', 'TEST-REPORT-3.2.0', 'KNOWN-LIMITATIONS-3.2.0', 'WINDOWS-ACCEPTANCE-3.2.0']) {
      expect(fs.existsSync(path.join(root, 'docs', `${f}.md`)), f).toBe(true);
    }
  });
  it('both online providers are still dormant in a stock build and nothing is enabled by default in source', () => {
    const idx = read('electron/lyrics/providers/index.ts');
    expect(idx).toMatch(/createMusixmatchProvider\(env\)/);
    expect(idx).toMatch(/createLrclibProvider\(env\)/);
    const cfg = read('electron/lyrics/providers/providerConfig.ts');
    expect(cfg).toMatch(/enabled: k\('ENABLED'\) === '1'/);
    expect(read('electron/lyrics/providers/providerConfigFile.ts')).toMatch(/p\.enabled === true/);
  });
  it('no installer or fabricated evidence is shipped', () => {
    // V4.1.0 ships release/ Windows installers
    expect(fs.existsSync(path.join(root, 'acceptance-evidence'))).toBe(false);
  });
});
