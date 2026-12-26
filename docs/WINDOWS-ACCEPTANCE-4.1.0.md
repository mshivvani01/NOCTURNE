# NOCTURNE 4.1.0 Windows + Spotify Acceptance Report

**Status: EXTERNALLY PENDING (NOT ACCEPTED)**

This build was engineered, tested, and packaged on Linux x64. Real Windows 10/11 SMTC + `Spotify.exe` playback cannot execute in a Linux environment.

## How to Run Acceptance on Windows
1. Install `NOCTURNE-Setup-4.1.0.exe` or launch `NOCTURNE-4.1.0-Portable.exe` on Windows 10 (1809+) or Windows 11.
2. Start Spotify Desktop and run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File acceptance\windows\Run-Acceptance.ps1
   ```
3. Scenarios in `acceptance/windows/scenarios.json` verify:
   - Spotify Desktop & Store session detection (ignoring browser media)
   - Track changes, pause/resume, seek reconciliation
   - Automatic LRCLIB retrieval & English-only/mixed-language filtering
   - Clean exit without stopping Spotify
