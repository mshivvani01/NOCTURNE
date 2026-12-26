import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_USER_AGENT_PRODUCT } from '../../electron/lyrics/providers/providerConfig';

const ROOT = join(__dirname, '..', '..');
const read = (f: string): string => readFileSync(join(ROOT, f), 'utf8');

describe('3.3.0 release metadata and honesty', () => {
  it('3.3.0 stays in the release history (superseded by 4.0.0; see release400.test.ts for the exact pin)', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect([pkg.version, lock.version, lock.packages['']?.version].every((v) => typeof v === 'string' && /^(?:3|4|5|6)\.\d+\.\d+$/.test(v))).toBe(true);
    expect(read('CHANGELOG.md')).toContain('3.3.0');
  });
  it('the provider User-Agent product token cannot drift from package.json', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    expect(APP_USER_AGENT_PRODUCT).toBe(`NOCTURNE/${pkg.version}`);
  });
  it('no source file hardcodes a stale NOCTURNE/x.y.z user agent', () => {
    for (const f of ['electron/lyrics/providers/lrclibProvider.ts', 'electron/lyrics/providers/musixmatchProvider.ts']) expect(read(f)).not.toMatch(/NOCTURNE\/\d+\.\d+\.\d+/);
  });
  it('the 3.3.0 documents exist', () => {
    for (const f of ['AUDIT', 'AUTOMATIC-LYRICS-ARCHITECTURE', 'PROVIDER-AUTHORIZATION', 'TEST-REPORT', 'SECURITY-REPORT', 'PERFORMANCE-REPORT', 'WINDOWS-ACCEPTANCE', 'RELEASE-NOTES', 'KNOWN-LIMITATIONS']) {
      expect(existsSync(join(ROOT, 'docs', `${f}-3.3.0.md`))).toBe(true);
    }
  });
  it('the docs do not claim acceptance, a live provider call or authorization', () => {
    const text = ['WINDOWS-ACCEPTANCE', 'PROVIDER-AUTHORIZATION', 'TEST-REPORT'].map((f) => read(`docs/${f}-3.3.0.md`)).join('\n');
    expect(text).toMatch(/BLOCKED/);
    expect(text).not.toMatch(/production[- ]ready/i);
    expect(text).not.toMatch(/live (request|call)s? (succeeded|passed)/i);
  });
  it('no credential or API key is committed in source', () => {
    for (const f of ['electron/lyrics/providers/providerConfig.ts', 'electron/main.ts']) expect(read(f)).not.toMatch(/apikey\s*[:=]\s*['"][A-Za-z0-9]{16,}/i);
  });
  it('Musixmatch cannot be activated by configuration alone: the production registry applies the obligation gate', () => {
    expect(read('electron/lyrics/providers/index.ts')).toMatch(/withObligations\(createMusixmatchProvider\(env\)/);
  });
});
