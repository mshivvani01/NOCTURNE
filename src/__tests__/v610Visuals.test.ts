import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ConstellationEngine } from '../engine/constellationEngine';
import { DEFAULT_SETTINGS, SETTINGS_KEY, SettingsStore } from '../services/settings';

const ROOT = join(__dirname, '..', '..');

describe('V6.1.0 visual polish, border light settings & cinematic mode', () => {
  it('provides balanced V6.1 defaults and sanitizes corrupt visual settings', () => {
    const store = new SettingsStore(null);
    expect(store.get().borderGlowEnabled).toBe(true);
    expect(store.get().borderIntensity).toBe('medium');
    expect(store.get().borderSpeed).toBe('normal');
    expect(store.get().cornerEmphasis).toBe('standard');
    expect(store.get().cinematicMode).toBe(false);

    const backing = new Map<string, string>();
    backing.set(
      SETTINGS_KEY,
      JSON.stringify({
        onboardingCompleted: true,
        autoDiscovery: false,
        borderGlowEnabled: 'invalid',
        borderIntensity: 'ultra-rgb',
        borderSpeed: 'warp',
        cornerEmphasis: 'none',
        cinematicMode: 123,
      }),
    );
    const restored = new SettingsStore({
      getItem: (k) => backing.get(k) ?? null,
      setItem: (k, v) => void backing.set(k, v),
      removeItem: (k) => void backing.delete(k),
    });
    expect(restored.get().borderGlowEnabled).toBe(DEFAULT_SETTINGS.borderGlowEnabled);
    expect(restored.get().borderIntensity).toBe('medium');
    expect(restored.get().borderSpeed).toBe('normal');
    expect(restored.get().cornerEmphasis).toBe('standard');
    expect(restored.get().cinematicMode).toBe(false);

    restored.update({ borderIntensity: 'high', borderSpeed: 'fast', cornerEmphasis: 'strong', cinematicMode: true });
    expect(restored.get().borderIntensity).toBe('high');
    expect(restored.get().borderSpeed).toBe('fast');
    expect(restored.get().cornerEmphasis).toBe('strong');
    expect(restored.get().cinematicMode).toBe(true);
  });

  it('keeps ConstellationEngine layout & active-word emphasis valid across updates', () => {
    const engine = new ConstellationEngine((t, px) => t.length * px * 0.55);
    engine.resize(1280, 720);
    engine.setEmphasis(true);
    engine.setWords(['stars', 'shine', 'tonight', 'across', 'the', 'sky']);
    engine.reveal(0);
    engine.reveal(1);
    engine.reveal(2);
    engine.setActive(2);
    engine.update(450);
    expect(engine.visibleCount()).toBe(3);
    expect(engine.stars[2].visible).toBe(true);
  });

  it('wires FlowingBorderLight and V6.1 settings controls in App and SettingsPanel', () => {
    const appSrc = readFileSync(join(ROOT, 'src', 'App.tsx'), 'utf8');
    const settingsSrc = readFileSync(join(ROOT, 'src', 'components', 'SettingsPanel.tsx'), 'utf8');
    const borderSrc = readFileSync(join(ROOT, 'src', 'components', 'FlowingBorderLight.tsx'), 'utf8');

    expect(appSrc).toContain('<FlowingBorderLight');
    expect(appSrc).toContain('cinematic-idle');
    expect(settingsSrc).toContain('Animated flowing border light');
    expect(settingsSrc).toContain('Border intensity');
    expect(settingsSrc).toContain('Motion speed');
    expect(settingsSrc).toContain('Corner emphasis');
    expect(settingsSrc).toContain('Cinematic mode');
    expect(borderSrc).toContain('prefers-reduced-motion: reduce');
    expect(borderSrc).toContain('samplePerimeter');
  });
});
