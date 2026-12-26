# Manual Windows test plan (1.9.1)

Run on a real Windows 10 (1809+) / 11 x64 laptop with the Spotify desktop app. **Every result below is currently "NOT PERFORMED". Fill the Result column yourself; do not copy these placeholders as results.**
Prepare two songs (A, B), and a matching `.lrc` for song A (a standard LRC, and ideally an Enhanced LRC). Build first: see `INSTALLER-VERIFICATION-1.9.1.md`. For development runs: `npm run dev` with `NOCTURNE_WINDOWED=1`.

| Test | Steps | Expected | Result |
|---|---|---|---|
| **A Spotify detection** | 1. Open Spotify. 2. Play song A. 3. Open NOCTURNE. 4. Compare track and artist | Title and artist shown match Spotify within ~2 s | NOT PERFORMED |
| A2 Not Spotify | Pause Spotify, play a YouTube video in a browser | NOCTURNE shows no media (it must not show the video) | NOT PERFORMED |
| **B Playback clock** | 1. Let song A play 30 s. 2. Watch the displayed position. 3. Pause Spotify. 4. Wait 10 s. 5. Resume | Position advances ~1 s/s; stops within ~1-2 s of pause and stays; continues from the right place on resume | NOT PERFORMED |
| B2 Seek | Drag Spotify's progress bar forward then back | NOCTURNE re-aligns within ~1-2 s | NOT PERFORMED |
| **C Track change** | 1. Play song B. 2. Watch NOCTURNE | Song A's lyrics/words disappear; B's title/artist appear; B's lyrics load only if previously imported | NOT PERFORMED |
| **D Local lyrics** | 1. Import the LRC (Settings/Import). 2. Play song A. 3. Quit and restart NOCTURNE. 4. Play song A again | Lyrics are reused automatically, also after the restart | NOT PERFORMED |
| D2 Timing labels | Import Enhanced LRC, standard LRC, TXT for three songs | Labels read exact word timing / estimated / not synchronised respectively | NOT PERFORMED |
| **E Constellation** | 1. Watch active words. 2. Let words age. 3. Look at upcoming words. 4. Resize/maximise/restore | Active word glows; completed words fade; future words subtle; layout stable, nothing clipped | NOT PERFORMED |
| E2 Frame rate | Run `scripts/perf-harness.cjs` or the browser's FPS meter in a dev build | Record the measured FPS. Do not assume 60 | NOT PERFORMED |
| **F Close behaviour** | 1. Keep Spotify playing. 2. Close NOCTURNE (button, then Esc on another run). 3. Check Spotify. 4. Reopen. 5. Task Manager | Spotify keeps playing; no NOCTURNE or leftover `powershell.exe` child remains; reopens cleanly | NOT PERFORMED |
| F2 Spotify restart | Close and reopen Spotify while NOCTURNE runs | NOCTURNE shows no media, then recovers by itself | NOT PERFORMED |
| **G Installer** | 1. Install the generated build. 2. Launch from the desktop shortcut. 3. Run A-F quickly. 4. Uninstall | Correct name/icon, Desktop + Start menu shortcuts; works; uninstall removes program and shortcuts; the app-data folder remains by design | NOT PERFORMED |
| G2 Upgrade | Install 1.9.0 (if available), import lyrics, install 1.9.1 over it | Lyrics library still present | NOT PERFORMED |
