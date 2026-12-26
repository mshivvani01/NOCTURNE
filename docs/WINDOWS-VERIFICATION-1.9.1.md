# Windows verification (1.9.1)

**Status: NOTHING in this release has been run on Windows.** The code was changed and tested on Linux only. Every row marked "unverified" below needs a real Windows 10 (1809+) / 11 machine with Spotify.

## Phase 1 audit summary
### Confirmed working (automated, Linux, simulated inputs only)
Wire sanitising, Spotify session selection, media tracker events, playback clock, timeline engine on real LRC/TXT fixture files, LRC/Enhanced-LRC/TXT parsing and timing labels, constellation layout quality metrics, IPC/security policy checks, local lyrics library logic, provider authorization gate, helper-process lifecycle with a fake process.
### Implemented but UNVERIFIED
The PowerShell/WinRT helper itself (`smtcScript.ts`) on real Windows; detection of Spotify desktop *and* Store builds; real SMTC field availability (position/duration/album vary by app); window controls, maximise/restore/minimise and Escape on Windows; shortcut launch; single-instance behaviour; high-DPI; 60 FPS; NSIS installer; fuses on the packaged exe; the local library surviving a restart in a packaged build.
### Defects found and fixed in 1.9.1
1. **Wrong session could be followed.** The helper used `GetCurrentSession()` (whatever Windows calls current: a browser tab, a video). Now every session is reported and only Spotify is selected in testable TypeScript (`selectSession`). *Behaviour change:* other players are no longer followed.
2. **Possible duplicate/orphan helper.** An `error` event on a still-running helper scheduled a restart without killing it. Now the failed helper is disposed first, restart scheduling is guarded, `launch()` refuses to start a second helper.
3. **Hung helper never recovered.** No watchdog existed. A helper silent for 10 s is now killed and restarted with the normal backoff, and the stale track is withdrawn (`unavailable`) rather than left on screen.
4. **Listener leaks / late errors.** All child listeners are removed on stop/failure; a no-op error listener prevents a late pipe/kill error from becoming an uncaught exception.
5. **Unsafe extrapolation.** A default/never-set `LastUpdatedTime` could add a huge delta to the position; the helper now only extrapolates 0 < delta < 6 h. The helper also exits after 5 consecutive WinRT failures so a fresh manager is created.
6. **Shutdown coverage.** The helper is now also stopped on `before-quit` / `will-quit`, not only through `quitApp()`.
7. **User data deleted on uninstall.** `deleteAppDataOnUninstall` was `true`; the lyrics library lives in app data. Now `false` (data is kept; see INSTALLER-VERIFICATION).
8. **Documentation** contradicted the code in many places (see below).
### Known defects NOT fixed
See `KNOWN-ISSUES-1.9.1.md`.
### Documentation inconsistencies found (all corrected in 1.9.1)
README said there is no Spotify/music integration (false since 1.6); README/INSTALL named 1.7.0 installers and "333 tests"; claimed uninstall removes app data; INSTALL told users to click through the SmartScreen warning (removed: not allowed advice); `verify-windows.ps1` header says 1.7 and only walks the demo flow (still true; the music checks are in MANUAL-TEST-PLAN-1.9.1.md).

## Phase 2: SMTC reliability matrix
| Scenario | Handling in code | Automated | On Windows |
|---|---|---|---|
| Spotify not running | no Spotify session -> `session:false` -> "no media" | yes | unverified |
| Spotify running/playing/paused/resumed | status mapped; tracker emits status-change | yes | unverified |
| Spotify closed | session disappears or status `closed` -> no session, lyrics stay as they are (1.9.0 behaviour) | yes | unverified |
| Spotify restarted | none -> active; same track does not look like a new track, a different one does | yes | unverified |
| Track change | one `track-change` per distinct track; clock reset | yes | unverified |
| Missing metadata / position / duration | honest `null`/absent, `no-metadata` presence, clock "unavailable" after 20 s | yes | unverified |
| Multiple sessions | Spotify only; playing > paused; current-session tie-break; cap 8 | yes | unverified |
| Stale metadata | `closed` ignored; watchdog withdraws data when the helper stops talking | yes | unverified |
| Temporary PowerShell/WinRT failure | helper exits after 5 errors / hangs -> watchdog -> backoff restart (1, 2, 5, 10, 30 s) then `unavailable` | yes (fake helper) | unverified |
| Duplicate polling | single `child`; guards in `start`/`launch`/`fail` | yes | unverified |
| NOCTURNE closes | provider stopped (own helper only); helper also self-exits if the parent dies | yes (logic) | unverified |
| Spotify is never terminated; no audio loopback, recording, scraping or unofficial endpoints | static tests forbid `Stop-Process`, `taskkill`, `process.kill`, `Try*Async` playback calls, network cmdlets, audio APIs in the helper/provider/main | yes | n/a |

SMTC exposes metadata, **not lyric text**. Lyrics come from imported `.lrc`/`.txt` files (reused per song). No online provider is enabled.

## Phase 6: window lifecycle
Unchanged from 1.9.0 apart from the extra quit hooks. Status of every item (shortcut launch, maximised start, minimise, maximise, restore, close, Esc, reopen, music keeps playing, no leftover process): **unverified on Windows**. Linux/Xvfb smoke tests from 1.9.0 (27/31, 4 window-manager checks cannot pass there) were **not re-run**.
