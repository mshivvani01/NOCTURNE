import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LyricsService } from '../../electron/lyrics/lyricsService';

describe('6.1.1 public beta isolation', () => {
  it('uses an empty main-process provider registry; legacy environment configuration is not read', () => {
    const main = readFileSync(new URL('../../electron/main.ts', import.meta.url), 'utf8');
    expect(main).toContain('new LyricsService([])');
    expect(main).not.toMatch(/createRemoteProviders|readProviderConfigFile|mergeProviderEnv/);
  });
  it('rejects remote search and load unconditionally', async () => {
    const service = new LyricsService([]);
    expect(service.listProviders()).toEqual([]);
    expect(await service.search({ requestId: 'q', title: 'Test' })).toEqual({ status: 'no-provider' });
    expect(await service.load({ requestId: 'l', providerId: 'lrclib', id: 'a' })).toEqual({ status: 'none' });
  });
  it('uses only the local library in the production renderer and has no online onboarding action', () => {
    const hook = readFileSync(new URL('../hooks/useMusicSession.ts', import.meta.url), 'utf8');
    expect(hook).toContain('new LyricsResolver([new LocalLibraryProvider(library)]');
    expect(hook).not.toContain('CachedProvider');
    const onboarding = readFileSync(new URL('../components/OnboardingModal.tsx', import.meta.url), 'utf8');
    expect(onboarding).not.toContain('Enable Automatic English Lyrics');
    const settings = readFileSync(new URL('../components/SettingsPanel.tsx', import.meta.url), 'utf8');
    expect(settings).not.toContain('Look for lyrics online automatically');
  });
});
