# NOCTURNE 5.0.0 Windows Acceptance Status

**Status**: EXTERNALLY PENDING (cannot execute real Windows 10/11 + `Spotify.exe` SMTC acceptance on Linux x64).

## Automated Windows Runner

Run `VERIFY-NOCTURNE-WINDOWS.ps1` on a Windows 10/11 machine with Spotify Desktop installed and playing an English track, and record the resulting evidence in `docs/WINDOWS-ACCEPTANCE-TEMPLATE-5.0.0.json`.

## Manual Acceptance Checklist (Windows 10/11)

1. Install via `NOCTURNE-Setup-5.0.0.exe` (or launch `NOCTURNE-5.0.0-Portable.exe`).
2. Complete one-time privacy onboarding and enable online LRCLIB lookup.
3. Open Spotify Desktop and play an English song (e.g., *Blinding Lights*).
4. Confirm NOCTURNE automatically detects `Spotify.exe` via Windows SMTC without manual search or LRC import.
5. Confirm synchronized English lyrics appear as illuminated stars connected into constellations and advance with playback.
6. Skip to another English song and confirm lyrics replace automatically.
7. Play a non-English or mixed-language track and confirm non-English/ambiguous sections are suppressed without falling back to demo lyrics.
8. Play an instrumental track and confirm the instrumental status is displayed without demo fallback.
