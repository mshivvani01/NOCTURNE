# Test report — 1.6.1

**Environment:** Linux (Ubuntu 24.04), Node v22.23.5, npm 10.9.9, Electron 45.5 under Xvfb with Openbox. **Nothing was run on Windows.**
Raw output of every command is in `docs/test-logs/`. All commands below were run on the final source tree, from a clean `node_modules`.

| # | Command | Result | Log |
|---|---|---|---|
| 1 | `npm ci` | exit 0, 472 packages, 0 vulnerabilities | `01-npm-ci.log` |
| 2 | `npm run typecheck` (renderer + electron) | exit 0 | `02-typecheck.log` |
| 3 | `npm run lint` | exit 0, 0 problems | `03-lint.log` |
| 4 | `npm test` | exit 0, **242 / 242 passed**, 17 files | `04-test.log` |
| 5 | `npm run build` (clean + typecheck + vite + tsc electron) | exit 0 | `05-build.log` |
| 6 | `npm run audit:prod` | exit 0, 0 vulnerabilities | `06-audit-prod.log` |
| 7a | `scripts/smoke-electron.cjs` — real Electron, built app | **31 / 31** checks | `07-smoke-electron.log` |
| 7b | `scripts/smoke-import.cjs` — real Electron, secure import IPC (new) | **17 / 17** checks | `07-smoke-import.log` |
| 8 | Resolve every relative `require()` in `dist-electron/**` | all resolve, incl. `./lyricsFile` and `./media/windowsMediaProvider` | `08-dist-electron-imports.log` |

## Test counts
Baseline as received (after `npm ci`): 221 passed / 16 files. 1.6.1: 242 passed / 17 files (+21 in `src/__tests__/recovery161.test.ts`). The full suite was run three times during the work
(221 baseline, 242 twice) with no failure; the pre-existing occasionally-flaky layout test noted in KNOWN-LIMITATIONS #11 did not fail in any of those runs, which does not prove it is fixed.

## What the new tests cover
Lyrics file validation (extension, size limit boundaries, UTF-8/UTF-16/NUL, control/bidi stripping, ZWJ/ZWNJ and Tamil preserved, hostile paths); strict import-response parsing;
the preload's media whitelist evaluated and compared with `sanitizeMediaState`; enhanced-LRC exactness, leading words, invalid word tags, estimated/mixed labels; tracker behaviour for
title-less sessions and for vanished sessions; MusicSession stale-lyrics cases (title-less session clears lyrics, same song returning reloads, late resolve discarded).

## Real-Electron import checks (7b)
The native dialog is replaced by a stub in the main process (a dialog cannot be driven headlessly); everything after it is the shipped code. Verified: valid `.lrc` and `.TXT`;
control characters/BOM/bidi stripped and CRLF normalised; Tamil text intact; a file exactly at 256 KB accepted; rejected with a helpful, path-free message: `.exe`, `song.lrc.exe`, >256 KB,
NUL/binary, UTF-16, invalid UTF-8, empty, a directory named `x.txt`, a missing file; cancel and multi-select -> canceled; the response never contains the filesystem path;
and, on Linux, `getMediaState()` reports `unavailable / unsupported-platform`.

## Not run (and therefore not claimed)
- **Any Windows test**, including the PowerShell/WinRT SMTC helper, Spotify detection, pause/resume, track change, session disappearance on a real player, installer, uninstaller, SmartScreen.
- `npm run dist` / `dist:linux-nowine`, `npm run verify:fuses`: no 1.6.1 installer was built; the 1.6.0 installer/fuse results in `TEST-REPORT-1.6.md` are historical.
- `scripts/perf-harness.cjs`, `scripts/smoke-packaged.sh`.
- The smoke scripts launch with `--no-sandbox` (root in a container); the shipped app keeps `sandbox: true`, asserted statically by `security.test.ts` but not exercised at runtime here.
- Renderer tests are logic/view-model tests (Vitest environment `node`); there are no DOM/React component tests.

## Reproducing the Electron checks
```
npm ci && npm run build
npm i --no-save --prefix /tmp/pw playwright     # outside the project; the lockfile is not touched
xvfb-run -a -s "-screen 0 1920x1080x24" bash -c 'openbox & sleep 1; NODE_PATH=/tmp/pw/node_modules node scripts/smoke-electron.cjs'
xvfb-run -a -s "-screen 0 1920x1080x24" bash -c 'openbox & sleep 1; NODE_PATH=/tmp/pw/node_modules node scripts/smoke-import.cjs'
```
Without a window manager, four maximize/minimize checks of `smoke-electron.cjs` fail (observed: 27/31); with Openbox all 31 pass.
