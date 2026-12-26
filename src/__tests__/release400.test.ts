import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createRemoteProviders } from '../../electron/lyrics/providers/index';
import {
  APP_USER_AGENT_PRODUCT,
  readConfig,
  readLrclibConfig,
} from '../../electron/lyrics/providers/providerConfig';

const root = path.resolve(__dirname, '..', '..');
const read = (...p: string[]): string => fs.readFileSync(path.join(root, ...p), 'utf8');

describe('4.0.0 release metadata, provider defaults & security invariants', () => {
  it('package.json, package-lock.json, User-Agent, README, INSTALL, and CHANGELOG all agree on 4.0.0', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect(pkg.version).toBe('6.1.1');
    expect(lock.version).toBe('6.1.1');
    expect(lock.packages['']?.version).toBe('6.1.1');
    expect(APP_USER_AGENT_PRODUCT).toBe('NOCTURNE/6.1.1');
    for (const f of ['README.md', 'INSTALL.md', 'CHANGELOG.md']) {
      expect(read(f), `${f} missing 4.0.0`).toContain('6.1.1');
    }
  });

  it('LRCLIB is enabled by default with no API key required and can be disabled via NOCTURNE_LRCLIB_ENABLED=0', () => {
    const def = readLrclibConfig({});
    expect(def.enabled).toBe(true);

    const off = readLrclibConfig({ NOCTURNE_LRCLIB_ENABLED: '0' });
    expect(off.enabled).toBe(false);

    const providers = createRemoteProviders({});
    const lrclib = providers.find((p) => p.id === 'lrclib');
    const musixmatch = providers.find((p) => p.id === 'musixmatch');
    expect(lrclib?.isConfigured()).toBe(true);
    expect(musixmatch?.isConfigured()).toBe(false);
  });

  it('Musixmatch remains strictly gated behind obligationsPending even if env vars are set', () => {
    const env = {
      NOCTURNE_MUSIXMATCH_ENABLED: '1',
      NOCTURNE_MUSIXMATCH_AUTH_REF: 'written-license-ref-2026',
      NOCTURNE_MUSIXMATCH_API_KEY: 'dummy-test-key-1234',
    };
    const cfg = readConfig(env, 'MUSIXMATCH');
    expect(cfg.enabled).toBe(true);
    const providers = createRemoteProviders(env);
    const musixmatch = providers.find((p) => p.id === 'musixmatch');
    expect(musixmatch?.isConfigured()).toBe(false);
    expect(musixmatch?.dormantReason?.()).toBe('obligations-pending');
  });

  it('contains no unauthorized Spotify private lyrics endpoints or token extraction', () => {
    const scanDirs = ['src', 'electron'];
    const forbidden = [
      /spclient\.wg\.spotify\.com/i,
      /color-lyrics\/v2/i,
      /sp_dc/i,
      /spotify-lyrics/i,
    ];
    for (const d of scanDirs) {
      const stack = [path.join(root, d)];
      while (stack.length > 0) {
        const cur = stack.pop()!;
        for (const ent of fs.readdirSync(cur, { withFileTypes: true })) {
          const full = path.join(cur, ent.name);
          if (ent.isDirectory()) {
            if (ent.name !== '__tests__' && ent.name !== 'node_modules') stack.push(full);
          } else if (/\.(ts|tsx|js|cjs|mjs)$/.test(ent.name)) {
            const text = fs.readFileSync(full, 'utf8');
            for (const rx of forbidden) {
              expect(text, `${full} matched ${rx}`).not.toMatch(rx);
            }
          }
        }
      }
    }
  });
});
