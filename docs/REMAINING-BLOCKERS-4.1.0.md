# NOCTURNE 4.1.0 Remaining Blockers

1. **Real Windows 10/11 + Spotify Desktop Acceptance (External Environment)**: Requires a physical/VM Windows 10/11 host with Spotify Desktop installed to execute `acceptance/windows/Run-Acceptance.ps1`.
2. **Code Signing Certificate**: `NOCTURNE-Setup-4.1.0.exe` and `NOCTURNE-4.1.0-Portable.exe` are unsigned; Windows SmartScreen will show an unverified-publisher prompt until signed with an Authenticode certificate.
3. **Playwright Electron Smoke (`npm run smoke:electron`)**: `playwright` is an optional dev dependency not included in `package.json`, so `smoke:electron` could not run in this environment.
