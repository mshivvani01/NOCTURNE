# Windows manual verification (to be run by a person on Windows 10 1809+/11 x64)
1. `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `npm audit --omit=dev`, `npm audit`; save the output.
2. `npm run dist` -> `release\\NOCTURNE-Setup-2.0.4.exe` (unsigned: do not bypass Windows warnings; sign with your own certificate for distribution). `npm run verify:fuses` on `release\win-unpacked\NOCTURNE.exe` after `npm run pack`.
3. Install; check desktop + Start Menu shortcuts, launch, close/reopen, Escape behaviour with each panel.
4. Check no startup entry (Task Manager > Startup, `Get-CimInstance Win32_StartupCommand`) and no service.
5. Start Spotify desktop, play a track: check title, artist, album, state, position/duration, pause/resume, seek, track change, quit/restart Spotify, a browser video playing (must be ignored). Close NOCTURNE: Spotify must keep playing.
6. Import Enhanced LRC, standard LRC, TXT matching the track; check labels (from file / estimated / not synchronised), current-word highlight, stale lyrics cleared on track change.
7. Uninstall; confirm library data survives (localStorage under %APPDATA%\NOCTURNE), reinstall over the previous version and confirm lyrics remain.
8. Record results in a new report; mark anything not run as BLOCKED.
