# Historical personal build documentation — NOT current public beta

# NOCTURNE 6.1.0 — Automatic English Spotify Lyrics Constellation Visualizer (Windows + Spotify acceptance NOT ACCEPTED / externally pending)

> **6.1.0 status.** 6.1.0 eliminates the unfiltered English document bypass (Defect A), removes English dictionary collisions such as `dare`/`sore`/`mere`/`grand`/`hum`/`per`/`sin`/`era`/`encore` from foreign-only flags (Defect B), suppresses minority foreign-language leakage (Defect C), enforces a centralized validation boundary across all lyrics sources (Defect D), eliminates automatic demo-mode fallback during active Spotify sessions, adds `detectLyricsLanguageCached` memoization, evaluates 1,040 diverse samples, and builds both `NOCTURNE-Setup-6.1.0.exe` and `NOCTURNE-6.1.0-Portable.exe` (unsigned). **Windows + Spotify acceptance has NOT been run on a Windows machine in this Linux build environment (NOT ACCEPTED)** — run `VERIFY-NOCTURNE-WINDOWS.ps1` or `acceptance/windows/Run-Acceptance.ps1` on Windows.

> **Historical 4.1.0 status.** 4.1.0 completes strict multi-stage English-only lyrics intelligence (`franc-min` trigram detection + Unicode script + romanized non-English markers + independent section-level validation, eliminating the majority-language loophole), enforces privacy-first onboarding (`autoDiscovery: false` until explicit user consent; zero pre-consent network requests), hardens `PlaybackClock` out-of-order rejection, upgrades `LyricsCache` to `v2` with legacy `v1` revalidation, verifies live `lrclib.net` retrieval, and builds both the Windows NSIS installer (`NOCTURNE-Setup-6.1.0.exe`) and Portable executable (`NOCTURNE-6.1.0-Portable.exe`) (unsigned; Windows SmartScreen may warn). **Musixmatch remains dormant** (`obligations-pending`). **Windows + Spotify acceptance has NOT been run on a Windows machine in this Linux build environment (NOT ACCEPTED)** — run `acceptance/windows/Run-Acceptance.ps1` on Windows to verify real Spotify Desktop playback.

> **Historical 4.0.0 status.** 4.0.0 enables zero-configuration automatic English synchronized lyrics retrieval via **LRCLIB** (no API key required; compliant `NOCTURNE/4.0.0` User-Agent, `/api/get` signature lookup + `/api/search` fallback + `503`/`429` retry/cooldown + Enhanced LRC word-sync extraction), adds offline **strict English-only language detection** (rejecting non-English scripts and romanized non-English lyrics, displaying `"NOCTURNE currently supports English lyrics only."`, and filtering mixed-language tracks to English sections while preserving timestamps), fixes seek-to-start re-fetch (`mediaTracker.ts`), adds configurable global timing offset (`-2000..+2000 ms`), configurable auto-match threshold, and a first-launch onboarding modal. **Musixmatch remains dormant** (`obligations-pending`) until its display/licensing obligations are satisfied. **Windows + Spotify acceptance has NOT been run on a Windows machine in this Linux build environment (NOT ACCEPTED)** — run `acceptance/windows/Run-Acceptance.ps1` on Windows to verify real Spotify Desktop playback.

## Historical 3.3.0 — Automatic lyrics pipeline, credit display and provider health (Development Build; online providers DORMANT; Windows + Spotify acceptance NOT performed)

> **3.3.0 status (read first).** 3.3.0 is an engineering increment on 3.2.0, verified only by a partial sandbox run (see `docs/TEST-REPORT-3.3.0.md`):
> retrieved lyrics now show their source credit, providers report health, Musixmatch is held dormant by code until its display obligations exist, and a matcher
> tie-break defect is fixed. The real Vitest suite, lint, build, installer, Windows and Spotify acceptance were NOT run for 3.3.0 - everything online is BLOCKED.
> Release notes: `docs/RELEASE-NOTES-3.3.0.md` - limitations: `docs/KNOWN-LIMITATIONS-3.3.0.md`.
>
> **3.2.0 status.** 3.2.0 completes the *automatic* lyrics path: Spotify (via Windows SMTC) → normalised track identity → local library → cache → authorized online providers → match → LRC/TXT parse → timeline → constellation, with cancellation, provider fallback, bounded retries and honest states. Most of that chain already existed in 3.1.1; 3.2.0 fixes the gaps that kept it from working end to end (`docs/AUTOMATIC-LYRICS-ARCHITECTURE-3.2.0.md`). **Live online retrieval is NOT operational in this delivery.** Both providers (Musixmatch, LRCLIB) stay **dormant** until whoever distributes the app holds the provider's written permission (and, for Musixmatch, a licensed API key) and configures it (`docs/PROVIDER-AUTHORIZATION-3.2.0.md`). No authorized live test was possible, so none is claimed; provider adapters were exercised only against fake HTTP. Imported `.lrc`/`.txt` files still work automatically for the songs they match. **Windows + Spotify acceptance has NOT been run and the product is NOT ACCEPTED** (`docs/WINDOWS-ACCEPTANCE-3.2.0.md`; test results: `docs/TEST-REPORT-3.2.0.md`; limits: `docs/KNOWN-LIMITATIONS-3.2.0.md`).
> New in 3.2.0: a distinct **"no online provider is set up / online lookup is off"** state (before, an unconfigured build said "No lyrics available", which was untrue); provider configuration through `<userData>\lyrics-providers.json` as well as environment variables (same three gates, never bypassed); stricter automatic matching (cover/tribute recordings are different songs; a candidate is applied silently only with a clear score lead); the built-in demo is no longer offered as if it were the lyrics of the song Spotify is playing; privacy text in Settings.

> **3.1.1 status (read first).** 3.1.1 is a *test-infrastructure* release (no features, no UI change). It was built on **Linux**: no Windows, no Spotify. **Windows + Spotify acceptance has still NOT been run; every real-Windows/Spotify scenario is BLOCKED and the product is NOT ACCEPTED** (`docs/FINAL-VALIDATION-REPORT-3.1.1.md`, `docs/FINAL-ACCEPTANCE-REPORT-3.1.1.md`). What changed: the four Electron smoke "failures" were investigated (environment, no window manager: they now report **BLOCKED** instead of a misleading FAIL, and pass 31/31 under a window manager; `docs/ELECTRON-SMOKE-INVESTIGATION-3.1.1.md`); the Windows harness records a run ID, an in-progress/complete/**interrupted** status, and BLOCKED rows for anything not executed, and a Spotify PID change alone is no longer treated as proof of a restart (`docs/ACCEPTANCE-HARNESS-AUDIT-3.1.1.md`, `docs/PROCESS-INDEPENDENCE-REVIEW-3.1.1.md`); a critical dev-dependency advisory (cross-spawn) was fixed via the lockfile. The next real acceptance must be run **by you on Windows**: see `acceptance/windows/README.md`.
>
> **Previous honest status (3.1.0, still true).** 3.1.0 was prepared on **Linux** (no Windows, no Spotify Desktop). **Windows + Spotify acceptance has NOT been run: every real-Windows test is BLOCKED and the release is classified NOT ACCEPTED** (`docs/FINAL-ACCEPTANCE-REPORT-3.1.1.md`). **Done here:** a fix for a real helper-watchdog gap (malformed output could keep a stale track on screen indefinitely), structured helper lifecycle logging, an opt-in acceptance log, three layers of automated tests (unit / real-process with a simulated helper / Windows-only integration), and a complete **Windows acceptance harness** (`acceptance/windows/`) that you run on your own machine and whose evidence regenerates the six reports. **No installer was built. Not code-signed.** Start with `acceptance/windows/README.md`.

## What NOCTURNE does
1. **Detects what Spotify is playing** through Windows *System Media Transport Controls* (SMTC) using a fixed, read-only PowerShell/WinRT helper (Windows 10 1809+). From 1.9.1 **only Spotify sessions are followed** (desktop `Spotify.exe` and the Store build); browsers, video players and other apps are ignored. It reads title, artist, album, play state, position and duration. It never controls playback, never records or loops back audio, never uses Spotify's API or credentials, never scrapes Spotify, and never stops Spotify (including when NOCTURNE closes).
2. **SMTC provides metadata, not lyrics.** On first launch, NOCTURNE keeps online lookup **disabled (`autoDiscovery: false`)** until you choose **Enable Automatic English Lyrics** in onboarding (or choose **Use Offline Mode Only**). Once consented, NOCTURNE automatically fetches matching synchronized English lyrics from **LRCLIB** (`https://lrclib.net`, no API key required; opt-out via `NOCTURNE_LRCLIB_ENABLED=0` or Settings) and filters them locally with strict English-only detection. **Musixmatch remains dormant** (`obligations-pending`). You can also import `.lrc` / `.txt` files (Settings -> Import lyrics), which are reused automatically from the local library (up to 200 entries) with search, format/timing filters, preview, metadata editing, duplicate review, delete with confirmation, JSON backup/restore (merge-only), and one-step Undo.
3. **Synchronises** words with the player position using a playback clock (`src/engine/playbackClock.ts`): free-runs between 1 Hz reports, holds on pause, resets on track change, clamps to the duration, rejects invalid positions, flags a stale/lost position, and corrects drift (ignore < 120 ms, slew to 2 s, seek beyond). Settings -> Diagnostics shows live media, clock, lyrics and provider state plus measured render values (frame rate, visible words, particle count); unmeasured values read "unavailable". It can refresh, restart the frame measurement, copy a summary and save a redacted report to a file.
4. **Draws** the constellation with a deterministic, collision-checked layout. Reduced-motion is honoured. Without media or lyrics the built-in demo (Play / Pause / Restart, Space) still works.

## Lyric timing quality (shown honestly in the UI)
| Format | Timing | Label |
|---|---|---|
| Enhanced LRC (`<mm:ss.xx>` per word) | exact word times from the file | word timing from file |
| Standard LRC (`[mm:ss.xx]` per line) | line starts exact; words interpolated | word timing estimated |
| TXT (no timestamps) | none: progressive reading at a steady pace, follows play/pause only | not synchronised |

## What is tested, and how
| Area | Automated on Linux (simulated inputs) | Manual on Windows |
|---|---|---|
| Spotify-only session selection, wire sanitising | yes | **not performed** |
| Helper process lifecycle (restart/backoff/watchdog/cleanup) with a *fake* process | yes | **not performed** |
| Real PowerShell/WinRT helper, real Spotify | no | **not performed** |
| Playback clock, timeline, real LRC/TXT fixtures | yes | **not performed** |
| Layout quality (0 violations in 180 layouts) | yes | visual check not performed |
| **Frame rate** | **not measured (no 60 FPS claim)** | not performed |
| Window controls, Esc, lifecycle | unit tests only | **not performed** |
| Installer & Portable | NSIS + Portable built on Linux (`dist:linux-nowine`, unsigned) | **not performed** |

Manual steps: `docs/MANUAL-TEST-PLAN-1.9.1.md`. Known issues: `docs/KNOWN-ISSUES-2.0.5.md` (still current for items not addressed in 2.1.0).

## Requirements
Node.js >= 22.12, npm 10. Building the Windows installer: a Windows 10/11 x64 machine is recommended.

## Commands
| Command | What it does |
|---|---|
| `npm ci` | Clean install from the lockfile |
| `npm run dev` | Vite + Electron (`NOCTURNE_WINDOWED=1` for a window; F2 = dev panel) |
| `npm run typecheck` / `npm run lint` / `npm test` | Checks (**run these first**; see docs/FINAL-TEST-REPORT-3.0.0.md) |
| `npm run build` | clean, typecheck, Vite build, compile Electron |
| `npm start` | Run the built app |
| `npm run pack` | Unpacked app in `release/win-unpacked` |
| `npm run acceptance:preflight` / `acceptance:run` | **Windows only.** Read-only preflight / the interactive acceptance harness (see `acceptance/windows/README.md`) |
| `npm run acceptance:finalize` / `acceptance:report` | Correlate latency + derive results / regenerate the six `docs/*-3.1.1.md` reports from an evidence folder |
| `npm run smoke:electron` | Real-Electron smoke on Linux/Windows. Exit 0 = all pass, 1 = a check failed, **3 = some checks BLOCKED** (no window manager) |
| `npm run smoke:electron:wm` | Linux only: the same under Xvfb + openbox (needs `xvfb-run`, `openbox`, `xprop`) for a full 31/31 |
| `npm run test:windows` | Windows-only integration tests (real PowerShell helper; skipped elsewhere) |
| `npm run dist` | NSIS installer `release/NOCTURNE-Setup-6.1.0.exe` + Portable `release/NOCTURNE-6.1.0-Portable.exe` |
| `npm run verify:fuses` | Assert Electron fuses of the packed exe |
| `npm run audit:prod` | `npm audit --omit=dev` |

## Using NOCTURNE
- **Title bar** (top right): Minimise, Maximise/Restore, Close. Drag by the empty top strip; double-click toggles maximise. Minimum window 720x480.
- **Esc**: closes an open Import or Settings panel first; otherwise closes NOCTURNE (fade-out). A main-process safety net ends the process if the page hangs.
- Closing ends the NOCTURNE process (no tray, no login item, no autostart) and stops only NOCTURNE's own helper. Spotify keeps playing (*intended; manual verification pending*).
- Demo: Play / Pause / Resume (button or Space), Restart.

## Installer and signing
NSIS x64, per-user default (elevation allowed), selectable directory, Desktop and Start-menu shortcuts, no autostart. **Uninstalling does not delete your lyrics library or other app data** (changed in 1.9.1; remove the app's data folder under `%APPDATA%` by hand if you want a fully clean removal). **The installer is not code-signed**, so Windows may warn; see `docs/INSTALLER-VERIFICATION-1.9.1.md` for the build steps and what is and is not verified.

## Security summary
contextIsolation on, sandbox on, nodeIntegration off, devTools dev-only, frozen preload, validated IPC (top frame, own page, strict payloads), navigation/`window.open` blocked, network requests other than file/data/blob cancelled, permissions and downloads denied, strict CSP, Electron fuses (RunAsNode off, NODE_OPTIONS off, `--inspect` off, OnlyLoadAppFromAsar on). Details: `docs/SECURITY-AUDIT-1.9.1.md` (delta) and `docs/SECURITY-AUDIT-1.9.md` (baseline). Not re-verified in a running app for 1.9.1.

## Dependency notes
`package.json` pins `minimatch@11.0.9` through `overrides` for electron-builder's tree. Do **not** run `npm audit fix --force` (it would downgrade electron-builder). If npm 10 crashes resolving dependencies with Vitest 4, regenerate the lockfile with `npx npm@11 install --package-lock-only`.

## Documentation
3.2.0: `docs/AUTOMATIC-LYRICS-ARCHITECTURE-3.2.0.md` · `docs/PROVIDER-AUTHORIZATION-3.2.0.md` · `docs/TEST-REPORT-3.2.0.md` · `docs/KNOWN-LIMITATIONS-3.2.0.md` · `docs/WINDOWS-ACCEPTANCE-3.2.0.md`. Earlier: `docs/FINAL-RELEASE-REPORT-2.3.0.md` · `docs/FINAL-TEST-REPORT-3.0.0.md` · `docs/MASTER-AUDIT-2.3.0.md` · *(historical:)* `docs/FINAL-RELEASE-REPORT-2.2.0.md` · `docs/MASTER-AUDIT-2.2.0.md` · `docs/LIBRARY-RECOVERY-REPORT-2.2.0.md` · *(historical:)* `docs/FINAL-RELEASE-REPORT-2.1.0.md` · *(historical:)* `docs/FINAL-RELEASE-REPORT-2.0.5.md` · `docs/KNOWN-ISSUES-2.0.5.md` · *(historical:)* `docs/FINAL-RELEASE-REPORT-2.0.4.md` · `docs/ESCAPE-RUNTIME-VERIFICATION-2.0.4.md` · `docs/WINDOWS-MANUAL-VERIFICATION-2.0.4.md` · *(historical:)* `docs/FINAL-RELEASE-REPORT-2.0.3.md` · `docs/ESCAPE-KEY-FIX-2.0.3.md` · `docs/LIBRARY-RECOVERY-2.0.3.md` · `docs/TEST-REPORT-2.0.3.md` · *(historical:)* `docs/FINAL-VERIFICATION-2.0.1.md` · `docs/TEST-REPORT-2.0.1.md` · `docs/WINDOWS-TESTING-2.0.1.md` · `docs/LYRICS-LIBRARY-2.0.1.md` · `docs/DIAGNOSTICS-2.0.1.md` · `docs/PLAYBACK-VERIFICATION-2.0.1.md` · `docs/SECURITY-AUDIT-2.0.1.md` · `docs/RELEASE-REPORT-2.0.1.md` · `docs/WINDOWS-VERIFICATION-1.9.1.md` · `docs/PLAYBACK-TEST-RESULTS-1.9.1.md` · `docs/INSTALLER-VERIFICATION-1.9.1.md` · `docs/SECURITY-AUDIT-1.9.1.md` · `docs/TEST-REPORT-1.9.1.md` · `docs/MANUAL-TEST-PLAN-1.9.1.md` · `docs/KNOWN-ISSUES-1.9.1.md` · `docs/PLAYBACK-SYNCHRONISATION-1.9.md` · `docs/CONSTELLATION-ENGINE-1.9.md`. Older per-release documents (1.4-1.9) are historical and describe the state at that time.

3.3.0: `docs/AUDIT-3.3.0.md` · `docs/PROVIDER-AUTHORIZATION-3.3.0.md` · `docs/AUTOMATIC-LYRICS-ARCHITECTURE-3.3.0.md` · `docs/TEST-REPORT-3.3.0.md` · `docs/SECURITY-REPORT-3.3.0.md` · `docs/PERFORMANCE-REPORT-3.3.0.md` · `docs/WINDOWS-ACCEPTANCE-3.3.0.md` · `docs/RELEASE-NOTES-3.3.0.md` · `docs/KNOWN-LIMITATIONS-3.3.0.md`
