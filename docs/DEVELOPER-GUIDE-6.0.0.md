# NOCTURNE 6.0.0 Developer Guide

## Architecture & Pipeline

`Spotify Desktop -> Windows GSMTC/SMTC -> MediaTracker -> MusicSession -> LyricsResolver (LRCLIB / Cache / Local) -> enforceEnglishPolicy() -> buildTimeline() -> PlaybackClock -> ConstellationCanvas`

- **Electron Main Process (`electron/`)**: Window management, CSP, IPC whitelist, Windows SMTC helper, local storage, and `LrclibProvider` (`User-Agent: NOCTURNE/6.0.0`).
- **Language Intelligence (`src/services/lyrics/languageDetector.ts`)**: Multi-stage offline classification (Unicode script analysis, `franc-min`, song/section/line context, Romanized detection, 128-entry LRU cache `detectLyricsLanguageCached`, centralized `enforceEnglishPolicy()` boundary).
- **In-App Diagnostics (`src/services/diagnosticsReport.ts`, `src/components/DiagnosticsPanel.tsx`)**: Exposes live `activeSessionApp`, `matchingConfidence`, `englishClassification`, `suppressedSections`, `latestProviderLatency`, clock drift, and redacted report export.

## Build & Verification Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run audit:prod
npm run dist:linux-nowine
npm run verify:fuses
npm run smoke:electron:wm   # Linux Xvfb + openbox Electron runtime smoke test
```
