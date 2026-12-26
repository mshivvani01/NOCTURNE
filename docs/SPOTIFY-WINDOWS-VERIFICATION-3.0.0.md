# Spotify / Windows SMTC verification 3.0.0

**Overall status: BLOCKED. No test in this document was run on Windows or with Spotify Desktop.**
Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

The brief requires genuine Windows 10/11 x64 and real Spotify Desktop. Neither exists here, and mocks are not accepted as acceptance evidence, so every real-world row below is BLOCKED.

| Area | Real Windows + Spotify | Code reviewed / unit-tested here (not acceptance) |
|---|---|---|
| Session detection, identification, availability | BLOCKED | `selectSession` / `isSpotifyApp` read and unit-tested (Spotify.exe and Store `SpotifyAB...` ids; non-Spotify sessions never followed; `closed` = stale) |
| Session disappear / recover / Spotify closing and restarting | BLOCKED | `MediaTracker` session-lost / same-track-resumes paths read; unit tests exist |
| Multiple media apps | BLOCKED | helper reports up to 8 sessions; selection in TypeScript; unit-tested |
| Metadata incl. Unicode, missing fields | BLOCKED | `cleanText` caps at 300 chars and strips controls/bidi; unit-tested |
| Artwork | **Not implemented** (never read from SMTC) | n/a |
| Playing/paused/stopped, position, duration, seek, track change | BLOCKED | position extrapolated from SMTC `LastUpdatedTime` in the script (sane-delta guard), clamped to duration; clock logic unit-tested |
| Helper start, timeout, invalid line, crash, restart, cleanup | BLOCKED on real PowerShell | fake-process tests: restart with backoff, hang watchdog (10 s), no double helper, listener removal, `stop()` kills only its own child; **new** slow retry (NOC-300-01) |
| Safe PowerShell execution | n/a | fixed constant script; only the parent pid (positive integer) is interpolated; `-NoProfile -NonInteractive -EncodedCommand`, `shell:false`, absolute `System32\WindowsPowerShell` path |
| Spotify independence | BLOCKED | the code only **reads** SMTC; it contains no call to `TryPlayAsync`/`TryPauseAsync`/any control method, never launches or kills Spotify, uses no credentials or network. Static reading only: "closing NOCTURNE leaves Spotify playing" has **not** been observed. |

## Known risk to test first on Windows
1. Spotify's SMTC timeline may update rarely; the script extrapolates, but the real drift is unmeasured.
2. `Get-Process` parent check and the `Await` 5 s timeout behaviour under a locked-down PowerShell (Constrained Language Mode, AppLocker) is unknown; the app then shows `unavailable` and now retries every 60 s.
3. Execution policy does not apply to `-EncodedCommand`, but endpoint-protection software may block encoded commands.

## How to run the real check (Windows 10 1809+/11, Spotify Desktop signed in)
Build per `INSTALL.md`, start NOCTURNE, then start Spotify and play a song. Record: detected title/artist, status changes on pause/resume, position after seeking, behaviour when Spotify is closed and reopened, and that Spotify keeps playing after NOCTURNE is closed.
