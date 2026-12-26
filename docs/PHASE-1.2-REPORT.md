# NOCTURNE Phase 1.2 — verification report

**Verdict: NOT yet release-ready.** All source-level and Linux runtime checks pass, but the Windows installer could not be
built or tested in this environment (Linux container, no Windows, no Wine). Steps 8, 9, 10 (Windows parts) remain open.
Nothing below is assumed; "NOT RUN" means not run.

Environment: Linux container, Node 22.23.5, npm 10.9.9, Electron 45.5.0 (Chromium 156.0.8078.109) under Xvfb with `--no-sandbox` (root container).

## Changes made in 1.2
- `package.json` 1.1.0 → **1.2.0**; `package-lock.json` (was stale at 1.0.0) regenerated via `npm version` → **1.2.0** in both lockfile locations.
- Description string updated; README updated.
- Added `scripts/verify-runtime.cjs` (Linux runtime/timing check) and `scripts/verify-windows.ps1` (Windows checklist). No application/source code was changed.

## Results
| # | Check | Result |
|---|---|---|
| 1 | package.json / lockfile version sync | PASS (both 1.2.0). Found real defect: lockfile was 1.0.0. |
| 2 | Clean `npm ci` (node_modules deleted) | PASS, 406 packages. Note: the Electron binary was *not* fetched by the install step in this environment; I ran `node node_modules/electron/install.js` manually (succeeded). On a normal machine postinstall does this. |
| 3 | `npm run typecheck` | PASS, exit 0 |
| 4 | `npm test` | PASS, 4 files / 44 tests |
| 5 | `npm run build` | PASS: dist (JS 278 kB, 91.6 kB gz) + dist-electron |
| 6 | Failures to fix | None found in 3–5 beyond the lockfile mismatch |
| 7 | Electron 45.5 | PASS on Linux: runtime reports electron 45.5.0, app launches, 1 window, `isFullScreen` true, preload API = `requestClose`,`getAppInfo` only, no `require/process/module` in renderer, external fetch blocked, `app.getVersion()` = 1.2.0 |
| 8 | Windows x64 NSIS installer | **FAILED/NOT PRODUCED.** `electron-builder --win --dir` succeeds (win-unpacked, fuses, asar integrity applied). Full NSIS build fails with `spawn wine ENOENT` and leaves only an incomplete stub + .7z; that output was discarded and is NOT a valid installer. Must be built on Windows. |
| 9 | Install / launch / full-screen / Escape / close / uninstall / relaunch on Windows | **NOT RUN** (no Windows). Linux equivalents: Escape → exit code 0 (smoke test); × button click → exit code 0 (verify-runtime). |
| 10 | No autostart | Code audit PASS: no `setLoginItemSettings`, tray or startup code (also asserted by a unit test); `getLoginItemSettings().openAtLogin` = false at runtime; NSIS config does not add Run keys. **Registry/Startup-folder check on Windows NOT RUN.** |
| 11 | Animations and word timings | See below |
| 12 | Limitations | See below |

## Word timings (measured in the running app, Linux/Xvfb, software rendering)
Reveal times of the 28 words observed in the first ~22 s, measured from when my observer attached (≈0.4 s after load, so absolute values include that offset; the startDelay is 1.2 s). Intervals matched the schedule:
"see"→"you"→"in"→"the"→"stars": 600, 605, 612, 600 ms (spec 600); "stars"→"tonight": 800 (spec 800); "tonight"→"soft": 1400 (spec 1400 = 0.6 gap + 0.8 + line gap); within later lines 595–605 ms. Jitter ≲15 ms, except "I"→"see" = 530 ms (≈70 ms short; likely observer start / first-frame effect — not investigated further). Only the first 28 of 41 default words and only one loop were measured; the hold/fade-out/replay cycle was not timed end-to-end. Unit tests (15 timeline tests) cover pause/resume/speed/reset logic.

## Constellation animations
Visually inspected screenshots at ~3 s, ~7 s, ~20 s: stars appear progressively, labels and connecting lines render, glow visible, no overlaps in the 28-word frame. Canvas non-blank check passed. **Caveats:** screenshots were taken at 1280×720 (Xvfb without a window manager did not resize the full-screen window to 1920×1080); I did not verify the fade-out/replay animation visually, easing details, or frame rate on real GPU hardware.

## Remaining limitations / known issues
1. **No Windows installer delivered; Windows install/uninstall/shortcut/icon/autostart behaviour untested.** Run `npm ci && npm run dist` then `scripts\verify-windows.ps1` on Windows.
2. Not code-signed → SmartScreen warning expected.
3. `npm audit` reports 12 advisories (2 critical, 1 high) in dev tooling (Vite 5/esbuild/Vitest 2, electron-builder transitive); previously assessed as dev-only (`npm audit --omit=dev` = 0 in Phase 1.1; not re-run in 1.2). Not upgraded to avoid scope creep/risk.
4. Layout of 40–60 words takes seconds in tests (2.2 s / 5.0 s test time on this machine) and the 40/60-word layouts still show line crossings (3 / 14) and 3 label overlaps at 60 words; the 7/20-word demo layouts are clean. Pre-existing from 1.1.
5. `enableEmbeddedAsarIntegrityValidation` fuse still off.
6. 60 fps claim from 1.1 was under software rendering only; not re-measured.
7. Electron version stated as 45.5.0 only; compatibility on Windows 10 vs 11 untested.
