# Windows verification (1.6) — to be run on Windows 10 1809+ / 11 x64
1. `npm ci; npm run dist`, or install `NOCTURNE-Setup-1.6.1.exe` (unsigned: SmartScreen -> More info -> Run anyway). Run `scripts\verify-windows.ps1`.
2. Helper sanity (no NOCTURNE): in PowerShell run the one-liner at the bottom of `scripts\verify-windows.ps1`; it must print "WinRT SMTC type available".
3. With nothing playing: Now Playing shows **No media detected**; demo Play still works.
4. Start Spotify desktop and play a song: title/artist (album if exposed), **Playing**, position/duration appear within ~2 s.
5. Pause/resume in Spotify: status flips within ~2 s. Skip track: text updates without restarting NOCTURNE; no duplicate flicker. Close Spotify: **No media detected**, constellation stays.
6. Repeat with a browser tab (YouTube) and another player to confirm "source app" handling.
7. Block PowerShell (or rename it) and relaunch: **Media information unavailable**, no crash.
8. Import: play a song, "Import lyrics…", pick an .lrc for that song; preview shows detected title; Save. Words should follow the song (estimated timing). Seek in Spotify: lyrics re-sync within ~1-2 s.
9. Import a .txt: shown as *Unsynchronized*; it follows play/pause only. Try a wrong-encoding/binary/oversized file: helpful error.
10. Record results (pass/fail, Windows build, Spotify version) in `docs/TEST-REPORT-1.6.1.md`.

## Status of every Windows item (as of the 1.6.1 recovery: **none executed on Windows**)
| Item | Status | Where covered |
|---|---|---|
| Spotify metadata detection | **OUTSTANDING** (not run) | steps 2, 4 |
| Media pause/resume | **OUTSTANDING** | step 5 |
| Track changes | **OUTSTANDING** | step 5 |
| Media session disappearance | **OUTSTANDING** | step 5 (close Spotify) |
| Local LRC import | **OUTSTANDING on Windows** (logic + IPC path tested on Linux/Electron, `smoke-import.cjs`) | step 8 |
| Local TXT import | **OUTSTANDING on Windows** (same) | step 9 |
| Minimize / maximize / restore | **OUTSTANDING on Windows** (31/31 on Linux/Xvfb+openbox, not Windows) | `scripts\verify-windows.ps1` |
| Application close | **OUTSTANDING on Windows** (exit code 0 on Linux) | `scripts\verify-windows.ps1` |
| Spotify keeps playing after NOCTURNE closes | **OUTSTANDING** | `scripts\verify-windows.ps1` |
| Installer and uninstaller | **OUTSTANDING** (no 1.6.1 installer built) | `scripts\verify-windows.ps1` |
Record results in a new `docs/TEST-REPORT-1.6.1-windows.md` with the Windows build, Spotify version, and pass/fail per item. Do not mark an item passed unless it was observed.
