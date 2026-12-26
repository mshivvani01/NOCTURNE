# NOCTURNE 6.0.0 Remaining Limitations

1. **Windows + Spotify Desktop Acceptance Pending**: Real Windows 10/11 + `Spotify.exe` GSMTC/SMTC execution could not run in this Linux x64 container and must be verified on Windows via `VERIFY-NOCTURNE-WINDOWS.ps1`.
2. **Unsigned Windows Binaries**: `NOCTURNE-Setup-6.0.0.exe` and `NOCTURNE-6.0.0-Portable.exe` are unsigned; Windows SmartScreen may prompt until signed with an Authenticode certificate.
3. **Linux-Skipped Platform Tests**: 6 Vitest tests skip on Linux (`4` in `acceptance310.test.ts` requiring `pwsh`, `2` in `windowsOnly310.test.ts` requiring `win32`).
4. **Dev-Only Dependency Advisories**: `npm audit --json` reports 11 advisories (`1` high in `tar`, `10` moderate in `glob`/`electron-builder` chain) confined to build tooling; `npm run audit:prod` reports 0 production vulnerabilities.
5. **Timing Precision**: Standard LRC files provide line-level timestamps (word animation between lines is estimated); genuine word-level timing is used when Enhanced LRC word tags are available.
