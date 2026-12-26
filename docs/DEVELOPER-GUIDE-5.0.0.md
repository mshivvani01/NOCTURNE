# NOCTURNE 5.0.0 Developer Guide

## Architecture Overview

- **Electron Main Process (`electron/`)**: Manages window lifecycle, CSP/security headers, IPC handlers, Windows SMTC helper (`electron/media/`), local SQLite/JSON persistence, and `LrclibProvider` (`electron/lyrics/providers/lrclibProvider.ts`, `User-Agent: NOCTURNE/5.0.0`).
- **Renderer (`src/`)**: React 18 + Vite 7 + TypeScript UI and constellation canvas renderer.
- **Language Intelligence (`src/services/lyrics/languageDetector.ts`)**:
  - Multi-stage offline pipeline: Unicode script identification, `franc-min` statistical classification, song-level and section-level classification, context-aware line classification, Romanized non-English detection, and 128-entry LRU memoization (`detectLyricsLanguageCached`).
  - `enforceEnglishPolicy()` serves as the centralized validation boundary across remote, local, cached, imported, and library lyrics.
- **Lyrics Resolver & Session (`src/services/lyrics/lyricsResolver.ts`, `src/services/musicSession.ts`)**:
  - Coordinates track changes, caching, language sanitization, and playback timeline without falling back to demo lyrics during an active Spotify session.

## Build & Verification Commands

```bash
npm run typecheck          # TypeScript check (renderer + electron)
npm run lint               # ESLint (0 errors, 0 warnings)
npm test                   # Vitest unit, regression, and eval suite
npm run build              # Production Vite + Electron TypeScript build
npm run audit:prod         # Production dependency vulnerability check
npm run dist:linux-nowine  # Build Windows NSIS + Portable executables on Linux
npm run verify:fuses       # Verify Electron fuses on release/win-unpacked/NOCTURNE.exe
```

## Windows Acceptance Verification

Run `VERIFY-NOCTURNE-WINDOWS.ps1` on Windows 10/11 with `Spotify.exe` playing an English song, then record results in `docs/WINDOWS-ACCEPTANCE-TEMPLATE-5.0.0.json`.
