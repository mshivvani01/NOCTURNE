# NOCTURNE 6.0.0 Windows Spotify Acceptance Report

**Status**: EXTERNALLY PENDING (real Windows 10/11 + `Spotify.exe` SMTC acceptance cannot execute in this Linux x64 build environment).

## How to Complete Acceptance on Windows 10/11

1. Extract the release ZIP on your Windows laptop.
2. Run the self-contained diagnostic utility (no administrator privileges required):
   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\VERIFY-NOCTURNE-WINDOWS.ps1 -TestLrclib -LaunchCheck
   ```
3. Launch `release\NOCTURNE-6.0.0-Portable.exe` (or install via `release\NOCTURNE-Setup-6.0.0.exe`).
4. Complete the one-time privacy onboarding (**Enable Automatic English Lyrics**).
5. Open **Spotify Desktop** and play English, non-English, mixed-language, instrumental, and unavailable tracks; test pause, resume, forward/backward seeking, and rapid song switching.
6. Review `docs\windows-diagnostics-6.0.0.json` / `docs\windows-diagnostics-6.0.0.md` and record final sign-off in `docs\WINDOWS-ACCEPTANCE-TEMPLATE-6.0.0.json`.
