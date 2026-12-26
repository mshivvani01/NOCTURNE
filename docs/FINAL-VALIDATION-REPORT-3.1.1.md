# Final validation report 3.1.1

**Product acceptance: NOT ACCEPTED. Windows + Spotify acceptance was NOT performed.** This release completes *test-infrastructure* work only. Test infrastructure completion is not product acceptance.

Environment: Linux 6.18 x64, Node v22.23.5, Electron 45 under Xvfb (+ openbox where stated), PowerShell 7.4.6 (syntax/pure-function tests only). No Windows, no Windows PowerShell 5.1, no Spotify, no installer.

## A. Automated tests (this machine; exact commands, exit codes)
| Gate | Command | Exit | Result |
|---|---|---|---|
| Install | `npm ci` | 0 | 0 vulnerabilities (`test-logs-3.1.1/npm-ci.log`) |
| Vitest (real runner) | `npm test` (= `vitest run`) | 0 | 43 files passed, 1 skipped; **736 passed, 6 skipped** (6 = Windows-only tests + PowerShell tests when `pwsh` is not on PATH) |
| Vitest with PowerShell 7 available | `NOCTURNE_PWSH=<pwsh> npx vitest run` | 0 | **740 passed, 2 skipped** (the 2 = Windows-only real-helper tests) |
| Renderer + Electron TypeScript | `npm run typecheck` | 0 | clean |
| ESLint | `npm run lint` | 0 | clean |
| Production build | `npm run build` | 0 | built in 1.3 s |
| Audit (prod) | `npm run audit:prod` | 0 | 0 vulnerabilities |
| Audit (all) | `npm audit` | 0 | 0 vulnerabilities (3.1.0 baseline: 1 critical, `cross-spawn`; fixed) |
| Electron smoke, window manager present | `npm run smoke:electron` under Xvfb+openbox | 0 | **31/31**, 0 BLOCKED |
| Electron smoke, no window manager | same, plain Xvfb | **3** | 27/31, **4 BLOCKED**, 0 failed |
Source of truth: `docs/test-logs-3.1.1/gates.json` (written by `scripts/acceptance/run-release-gates.cjs`, not by hand) and the raw logs beside it. Baseline of 3.1.0 before any change: `test-logs-3.1.1/baseline-3.1.0/` (710 passed; audit exit 1).
A first gate run in this session **failed** (typecheck, lint, build, smoke) because of errors in a new test file I had just written; they were fixed and the whole gate set re-run. Only the second, fully green run is recorded in `gates.json`; this note is here so the history is not hidden. The Vitest runner is the real Vitest; no custom runner substitutes it.
Not run: `smoke:escape`, `smoke:a11y`, `smoke:recovery` (need xdotool and were not part of this phase's brief), `perf-harness`, `npm run pack/dist` (no Windows build environment).

Test additions: 26 tests in `src/__tests__/harness311.test.ts` (invalid helper output: wrong-schema and 2 MB line; duplicate-start prevention; real SIGKILLed-owner orphan test; run integrity; static PowerShell 5.1/safety contract; smoke exit-code contract; release metadata). Mutation-checked: disabling the orphan guard or the integrity check makes the corresponding tests fail.
Existing coverage retained (helper init timeout, malformed output, crash loops, prolonged unavailability and recovery, shutdown cleanup: `helperProcess310.test.ts`, `helperLifecycle310.test.ts`). **All of these use a simulated helper, not PowerShell/WinRT.**

## B. Windows operating-system integration tests
All **BLOCKED** (no Windows). Includes `npm run test:windows` (real PowerShell helper), PowerShell 5.1 execution of the harness, provider-fault scenarios H02/H04/H05/H06/H11 against the real helper, and the Electron smoke on Windows.

## C. Real Spotify acceptance
All **BLOCKED**: S01-S15, D01-D05, H01-H13 (real-app parts), PA-PF. 0 PASS / 0 FAIL / 39 BLOCKED (`FINAL-ACCEPTANCE-REPORT-3.1.1.md`).

## D. What remains BLOCKED and why
Everything in B and C: requires Windows 10/11 + Spotify Desktop. Also BLOCKED: installer build and fuse verification (no Windows/Wine), 60 FPS measurement, visual/UI verification on Windows.

## Changes in this release
See `CHANGELOG.md`, `ACCEPTANCE-HARNESS-AUDIT-3.1.1.md`, `ELECTRON-SMOKE-INVESTIGATION-3.1.1.md`, `PROCESS-INDEPENDENCE-REVIEW-3.1.1.md`.

## Work not completed from the brief
- No end-to-end execution of the PowerShell harness (impossible without Windows); only parse + static contract tests. This is the main residual risk.
- Hardening of timeouts/quoting is by review; no defects were found by reading, but none could be exercised (e.g. paths with spaces).
- The three extra Electron smokes were not rerun.

## Next step (yours)
On Windows 10/11 with Spotify Desktop signed in: follow `acceptance/windows/README.md` (preflight, then `Run-Acceptance.ps1`, then `acceptance:finalize`, then `acceptance:report`). Only a run that finishes with `runStatus: complete`, a complete environment record and every required scenario PASS can change the verdict.
