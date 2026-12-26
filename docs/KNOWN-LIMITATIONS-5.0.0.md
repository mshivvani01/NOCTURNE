# NOCTURNE 5.0.0 Known Limitations

1. **Windows Runtime Acceptance Pending**: Real Windows 10/11 + `Spotify.exe` SMTC end-to-end acceptance cannot be executed on Linux x64 and must be run on Windows using `VERIFY-NOCTURNE-WINDOWS.ps1`.
2. **Unsigned Windows Binaries**: `NOCTURNE-Setup-5.0.0.exe` and `NOCTURNE-5.0.0-Portable.exe` are unsigned; Windows SmartScreen may display an unknown-publisher prompt on first launch.
3. **Linux-Skipped Platform Tests**: 6 automated tests skip on Linux (`4` in `acceptance310.test.ts` requiring `pwsh`, `2` in `windowsOnly310.test.ts` requiring `win32`).
4. **Electron Smoke Harness**: `npm run smoke:electron` did not run because the optional `playwright` package is not installed in this container.
5. **Dev Dependency Advisories**: `npm audit --json` reports 12 advisories (`1` high, `10` moderate, `1` low) in dev/build dependencies; `npm run audit:prod` reports 0 production vulnerabilities.
