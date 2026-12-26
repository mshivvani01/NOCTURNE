# Test report (1.9.1)

**Read this first:** the authoring sandbox had **no npm registry access** (`docs/test-logs-1.9.1/01-npm-ci-FAILED-no-network.log`), so `npm ci`, the real Vitest, ESLint, the full TypeScript project build, Vite, `npm audit`, the Electron smoke tests and electron-builder were **NOT run for 1.9.1**. Nothing below claims otherwise.

## Environment
Linux 6.18 (Firecracker VM, 1 vCPU, Intel Xeon @ 2.10 GHz), Node v22.23.5, npm 10.9.9, global `tsx` 4.23.12 and `typescript` 6.0.3. Not Windows. No Spotify. No display.

## What WAS run
| Check | Command | Result |
|---|---|---|
| Unit/regression tests | `tsx` + a **small Vitest-compatible shim** (describe/it/expect/vi subset written only for this sandbox; **not shipped, not Vitest**) over the project's own 23 `*.test.ts` files, one process per file | **441 passed, 0 failed, 0 skipped** (23 files). Log: `docs/test-logs-1.9.1/04-test-offline-shim.log` |
| Baseline sanity of the shim | same runner on the untouched 1.9.0 tree | 393 / 393, exactly the count 1.9.0's own report states with real Vitest |
| Partial type check | `tsc -p <temporary tsconfig>` (strict, noUnusedLocals/Parameters, `@types/node`) on the 6 changed non-React modules: `windowsMediaProvider.ts`, `mediaProtocol.ts`, `smtcScript.ts`, `playbackClock.ts`, `musicSession.ts`, `mediaTracker.ts` | 0 diagnostics. Log: `docs/test-logs-1.9.1/02-typecheck-partial.log`. TS 6.0.3, whereas the project pins `^5.6` |
| Mutation check of the new tests | temporarily broke the code under test | disabling Spotify filtering -> 6 new tests fail; removing the dispose-on-error fix -> the regression test fails; both restored. (Removing the two duplicate-launch guards alone fails nothing: they are defence-in-depth behind the error-handler fix, which is the covered behaviour.) |
| Layout compute timing | `tsx` micro-benchmark, 30 seeds per size | `docs/test-logs-1.9.1/09-layout-compute-timing.log` (see PLAYBACK-TEST-RESULTS-1.9.1.md) |

## Counts
Executed 441, passed 441, failed 0, skipped 0. Baseline 393 -> +34 (`windows191.test.ts`) +14 (`lyricsFixtures191.test.ts`). Two existing assertions were deliberately changed because the behaviour they encoded changed (see CHANGELOG): `deleteAppDataOnUninstall` expectation, and the legacy single-session payload in `media.test.ts` now carries a Spotify app id. No test was removed or weakened to pass; the version expectations were bumped to 1.9.1.

## NOT run (and so unverified for 1.9.1)
`npm ci` · real `vitest run` · `npm run typecheck` (renderer/React/Electron types unavailable) · `npm run lint` · `npm run build` · `npm audit --omit=dev` · Electron smoke tests (`scripts/smoke-electron.cjs`) · `electron-builder` / packaging checks / fuse verification · anything on Windows or with Spotify. **Run `npm ci && npm run typecheck && npm run lint && npm test && npm run build && npm run audit:prod` before trusting this tree.** Residual risk: a type error in an *unchecked* file (e.g. `main.ts`: the added `before-quit`/`will-quit` handlers) or a lint rule violation is possible.

## Automated vs manual
Everything above is automated and Linux-only. Manual Windows tests are in `docs/MANUAL-TEST-PLAN-1.9.1.md`; **all are "not performed"**.
