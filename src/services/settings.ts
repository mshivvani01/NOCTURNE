import type { KeyValueStorage } from './lyrics/lyricsLibrary';

export const SETTINGS_KEY = 'nocturne.settings.v1';

export type BorderIntensity = 'low' | 'medium' | 'high';
export type BorderSpeed = 'slow' | 'normal' | 'fast';
export type CornerEmphasis = 'subtle' | 'standard' | 'strong';

export interface NocturneSettings {
  /** Master switch for ONLINE lyrics lookup. Off = nothing is ever sent anywhere; the local library still works. */
  autoDiscovery: boolean;
  /** Online provider ids the user turned off. */
  disabledProviders: string[];
  /** Strict English-only lyrics policy (enabled by default). */
  englishOnly: boolean;
  /** Global lyrics timing offset in milliseconds (-5000..5000). Positive = lyrics appear earlier. */
  timingOffsetMs: number;
  /** Minimum match confidence score for automatic lyrics loading (0.75..0.98). */
  autoAcceptThreshold: number;
  /** Whether the first-launch onboarding notice has been explicitly completed. */
  onboardingCompleted: boolean;
  /** V6.1: Animated flowing border light overlay. */
  borderGlowEnabled: boolean;
  /** V6.1: Border light intensity ('low' | 'medium' | 'high'). */
  borderIntensity: BorderIntensity;
  /** V6.1: Border light flow speed ('slow' | 'normal' | 'fast'). */
  borderSpeed: BorderSpeed;
  /** V6.1: Corner margin emphasis ('subtle' | 'standard' | 'strong'). */
  cornerEmphasis: CornerEmphasis;
  /** V6.1: Cinematic mode reduces chrome footprint during idle playback. */
  cinematicMode: boolean;
}

export const DEFAULT_SETTINGS: NocturneSettings = {
  autoDiscovery: false,
  disabledProviders: [],
  englishOnly: true,
  timingOffsetMs: 0,
  autoAcceptThreshold: 0.9,
  onboardingCompleted: false,
  borderGlowEnabled: true,
  borderIntensity: 'medium',
  borderSpeed: 'normal',
  cornerEmphasis: 'standard',
  cinematicMode: false,
};

function clampNumber(v: unknown, min: number, max: number, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

/** Small persisted settings store. Tolerates corrupt/unavailable storage and enforces onboarding consent before online lookup. */
export class SettingsStore {
  private value: NocturneSettings = { ...DEFAULT_SETTINGS };
  private listeners = new Set<(s: NocturneSettings) => void>();

  constructor(private readonly storage: KeyValueStorage | null) {
    try {
      const raw = storage?.getItem(SETTINGS_KEY);
      if (raw) {
        const p = JSON.parse(raw) as Partial<NocturneSettings>;
        const onboardingCompleted =
          typeof p.onboardingCompleted === 'boolean' ? p.onboardingCompleted : DEFAULT_SETTINGS.onboardingCompleted;
        // Upgrading from V4.0 or earlier without completed onboarding must never enable online discovery silently.
        const autoDiscovery =
          onboardingCompleted && typeof p.autoDiscovery === 'boolean'
            ? p.autoDiscovery
            : false;
        this.value = {
          autoDiscovery,
          disabledProviders: Array.isArray(p.disabledProviders)
            ? p.disabledProviders.filter((x): x is string => typeof x === 'string').slice(0, 50)
            : [],
          englishOnly: typeof p.englishOnly === 'boolean' ? p.englishOnly : DEFAULT_SETTINGS.englishOnly,
          timingOffsetMs: Math.round(clampNumber(p.timingOffsetMs, -5000, 5000, DEFAULT_SETTINGS.timingOffsetMs)),
          autoAcceptThreshold:
            Math.round(clampNumber(p.autoAcceptThreshold, 0.75, 0.98, DEFAULT_SETTINGS.autoAcceptThreshold) * 100) / 100,
          onboardingCompleted,
          borderGlowEnabled:
            typeof p.borderGlowEnabled === 'boolean' ? p.borderGlowEnabled : DEFAULT_SETTINGS.borderGlowEnabled,
          borderIntensity: oneOf(p.borderIntensity, ['low', 'medium', 'high'] as const, DEFAULT_SETTINGS.borderIntensity),
          borderSpeed: oneOf(p.borderSpeed, ['slow', 'normal', 'fast'] as const, DEFAULT_SETTINGS.borderSpeed),
          cornerEmphasis: oneOf(p.cornerEmphasis, ['subtle', 'standard', 'strong'] as const, DEFAULT_SETTINGS.cornerEmphasis),
          cinematicMode: typeof p.cinematicMode === 'boolean' ? p.cinematicMode : DEFAULT_SETTINGS.cinematicMode,
        };
      }
    } catch {
      this.value = { ...DEFAULT_SETTINGS };
    }
  }

  get(): NocturneSettings {
    return this.value;
  }

  update(patch: Partial<NocturneSettings>): void {
    const onboardingCompleted =
      typeof patch.onboardingCompleted === 'boolean' ? patch.onboardingCompleted : this.value.onboardingCompleted;
    const requestedAuto =
      typeof patch.autoDiscovery === 'boolean' ? patch.autoDiscovery : this.value.autoDiscovery;
    const next: NocturneSettings = {
      ...this.value,
      ...patch,
      onboardingCompleted,
      autoDiscovery: onboardingCompleted ? requestedAuto : false,
      timingOffsetMs: Math.round(
        clampNumber(patch.timingOffsetMs ?? this.value.timingOffsetMs, -5000, 5000, DEFAULT_SETTINGS.timingOffsetMs),
      ),
      autoAcceptThreshold:
        Math.round(
          clampNumber(
            patch.autoAcceptThreshold ?? this.value.autoAcceptThreshold,
            0.75,
            0.98,
            DEFAULT_SETTINGS.autoAcceptThreshold,
          ) * 100,
        ) / 100,
      borderGlowEnabled:
        typeof patch.borderGlowEnabled === 'boolean' ? patch.borderGlowEnabled : this.value.borderGlowEnabled,
      borderIntensity: oneOf(patch.borderIntensity ?? this.value.borderIntensity, ['low', 'medium', 'high'] as const, DEFAULT_SETTINGS.borderIntensity),
      borderSpeed: oneOf(patch.borderSpeed ?? this.value.borderSpeed, ['slow', 'normal', 'fast'] as const, DEFAULT_SETTINGS.borderSpeed),
      cornerEmphasis: oneOf(patch.cornerEmphasis ?? this.value.cornerEmphasis, ['subtle', 'standard', 'strong'] as const, DEFAULT_SETTINGS.cornerEmphasis),
      cinematicMode: typeof patch.cinematicMode === 'boolean' ? patch.cinematicMode : this.value.cinematicMode,
    };
    this.value = next;
    try {
      this.storage?.setItem(SETTINGS_KEY, JSON.stringify(this.value));
    } catch {
      /* keep the in-memory value */
    }
    for (const l of [...this.listeners]) l(this.value);
  }

  subscribe(l: (s: NocturneSettings) => void): () => void {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  }

  canUseOnlineLyrics(): boolean {
    return this.value.onboardingCompleted && this.value.autoDiscovery;
  }

  isProviderEnabled(id: string): boolean {
    return this.canUseOnlineLyrics() && !this.value.disabledProviders.includes(id);
  }
}
