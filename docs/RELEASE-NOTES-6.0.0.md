# NOCTURNE 6.0.0 Release Notes

Release Date: 2026-12-15  
Version: `6.0.0` (upgraded from `5.0.0`)

## What Changed in 6.0.0

- **Electron Runtime Smoke Verification Resolved**: Executed real `Electron 45.5.0` runtime smoke testing under `Xvfb` + `openbox` (`scripts/smoke-electron.cjs` updated with isolated `--user-data-dir` and onboarding verification) — **33/33 checks passed, 0 failed, 0 blocked**.
- **In-App Diagnostics Enhanced**: Wired real `activeSessionApp`, `matchingConfidence`, `englishClassification`, `suppressedSections`, and `latestProviderLatency` into `LyricsResolver`, `MusicSession`, and `diagnosticsReport.ts` (redacted in copied/exported reports).
- **Self-Contained Windows Diagnostic Utility Upgraded**: Expanded `VERIFY-NOCTURNE-WINDOWS.ps1` to verify OS/architecture, Spotify Desktop installation/process, Windows SMTC sessions, SHA-256 checksums, optional consented LRCLIB connectivity, startup health, app logs, and JSON/Markdown report generation.
- **Dependency Security Hardened**: Ran `npm audit fix` (non-breaking), eliminating the `minimatch` low-severity advisory while preserving `electron-builder@26.18.1`.
- **Standalone Windows Executables Rebuilt**: `NOCTURNE-Setup-6.0.0.exe` and `NOCTURNE-6.0.0-Portable.exe` built from the V6.0.0 source tree and verified via `verify:fuses` and `app.asar` inspection.
