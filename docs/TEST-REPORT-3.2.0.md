# Test report (3.2.0)

Environment: Linux (container), Node 22, npm 10, Electron 45 (binary downloaded for the smoke test). **Not Windows.** Logs: `docs/test-logs-3.2.0/`.

## Gates actually run (exit codes in `test-logs-3.2.0/exitcodes.txt`)
| Command | Result |
|---|---|
| `npm ci` | exit 0, 0 vulnerabilities reported by the install |
| `npm run typecheck` | exit 0 (renderer + electron projects) |
| `npm run lint` | exit 0 |
| `npm test` (Vitest 4.1.12, the project's own installation) | see "Final run" below |
| `npm run build` | exit 0 (clean, typecheck, Vite build, Electron compile) |
| `npm audit --omit=dev` | exit 0, **found 0 vulnerabilities** |
| `npm run smoke:electron:wm` (real Electron under Xvfb, **no window manager available: openbox could not be installed**) | **27/31 passed, 0 failed, 4 BLOCKED** (the same four window-manager-dependent checks that 3.1.1 reports as BLOCKED). Exit 3. This is a Linux launch/demo smoke of the built app, not a Windows or Spotify test. |

## What changed in the suite
- **New `automatic320.test.ts` (42 tests)** driving the real `MusicSession -> LyricsResolver -> CachedProvider -> IpcRemoteProvider -> validated IPC bridge -> LyricsService` chain with a scripted main-process provider (the only fake) - or fake HTTP for the LRCLIB adapter. Covers: automatic retrieval after detection (no import), data minimisation, no repeat search for an unchanged track, local library before network, missing metadata, slow lookup vs track change (late answer never shown, request cancelled over IPC, old lyrics cleared synchronously), no stale words after a lyric-less song or metadata loss, A->B->A cache behaviour (metadata cached, lyric text never stored), not-configured / user-disabled states, provider fallback (unavailable, empty), provider timeout, bounded rate-limit retries (exactly 5), offline + recovery, empty/malformed reply, missing / cover / remix / ambiguous / unknown-artist / duplicate-title matching, matcher unit cases (cover, remix, live, featured artist, remaster/explicit, score lead, near-duplicates, different artists), pause/resume/seek both directions, replay of the same song, TXT (unsynchronized, position not used), standard vs enhanced LRC labels, constellation integration (a faithful copy of the hook's scene logic driving the real `ConstellationEngine`), authorization gates (dormant stock build sends zero requests, config file cannot bypass any gate, only boolean `true` enables, env overrides file, hostile/oversized/unreadable file, secrets absent from the renderer-facing provider list), and an authorized-LRCLIB **simulation** over fake HTTP restricted to `lrclib.net`.
- **New `release320.test.ts`** (version/documents/honesty/dormancy).
- Mutation check: removing the synchronous `timeline.clear()` on track change made 2 of the new tests fail; restored.
- **Existing tests changed (4 assertions, on purpose):** `discovery17` (3) and `lyricsService17` (1) asserted the old behaviour that an unconfigured/disabled provider yields `missing` / "No lyrics available"; they now assert `not-configured` / `NOT_CONFIGURED`. Version pins in `harness311.test.ts` and `release310.test.ts` were relaxed to agreement/3.x (exact pin in `release320.test.ts`), as earlier releases did. No other test was altered or skipped.

## Final run
`npm test`: **45 test files passed, 1 skipped; 783 tests passed, 6 skipped, 0 failed** (31.7 s). The skipped file is `windowsOnly310.test.ts` (real PowerShell/WinRT helper tests; they run only on Windows via `npm run test:windows` and were **not run**). Baseline before changes was 736 passed / 6 skipped; the difference is the 42 + 5 new tests.

## Not run / not claimed
- Windows 11 acceptance, Spotify Desktop, the packaged installer, `npm run test:windows`: **not run** (`WINDOWS-ACCEPTANCE-3.2.0.md`).
- Any live call to LRCLIB or Musixmatch: **not made**; no authorization exists.
- The 4 window-manager smoke checks: BLOCKED (no window manager in this environment).
- No frame-rate measurement.
