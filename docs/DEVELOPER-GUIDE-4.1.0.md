# NOCTURNE 4.1.0 Developer Guide

## Requirements
- Node.js >= 22.12 (verified on `v22.14.0`), npm 10+.

## Key Commands
- `npm ci`: Clean install from `package-lock.json`.
- `npm run typecheck`: TypeScript check for renderer (`tsconfig.json`) and Electron main (`tsconfig.electron.json`).
- `npm run lint`: ESLint across the repository.
- `npm test`: Vitest suite (`53` files passed, `1` Windows-only skipped on Linux).
- `npm run build`: Clean + typecheck + Vite bundle + Electron TypeScript build.
- `npm run dist`: Build Windows NSIS + Portable on Windows.
- `npm run dist:linux-nowine`: Cross-build Windows NSIS + Portable on Linux without Wine.
- `npm run verify:fuses`: Verify Electron security fuses on `release/win-unpacked/NOCTURNE.exe`.
- `npm run audit:prod`: Run `npm audit --omit=dev`.

## Architecture Highlights (V4.1.0)
- **Language Intelligence (`src/services/lyrics/languageDetector.ts`)**: Multi-stage pipeline using `franc-min` trigram classification, Unicode script detection, diacritic & Romanized non-English markers, intra-line phrase suppression, and independent section-level validation.
- **Privacy Gate (`src/services/settings.ts`, `src/hooks/useMusicSession.ts`)**: `canUseOnlineLyrics()` enforces `onboardingCompleted && autoDiscovery`.
- **Caching (`src/services/lyrics/lyricsCache.ts`, `src/providers/lyrics/cachedProvider.ts`)**: `nocturne.lyricsCache.v2` persists `kind`, `credit`, `trackKey`, `languageClass`, and `syncQuality`, and revalidates legacy `v1` entries on load.
- **Sync (`src/engine/playbackClock.ts`)**: Monotonic clock with out-of-order rejection, drift slewing, and `< 500 ms` seek snapping.
- **Provider (`electron/lyrics/providers/lrclibProvider.ts`)**: LRCLIB `/api/get` + `/api/search` fallback, `NOCTURNE/4.1.0` User-Agent, retry/cooldown, version mismatch rejection. Musixmatch remains dormant (`obligations-pending`).
