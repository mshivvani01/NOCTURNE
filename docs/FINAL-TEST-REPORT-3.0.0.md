# Final test report 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.
Working tree: `NOCTURNE-3.0.0` (copied from the unmodified 2.3.0 archive). Logs: `docs/test-logs-3.0.0/`. The full sequence below was run **after the final code change**.

| # | Command | Exit | Result |
|---|---|---:|---|
| 1 | `npm ci` | 0 | installed from lockfile |
| 2 | `tsc --noEmit -p tsconfig.json` (renderer) | 0 | clean |
| 3 | `tsc --noEmit -p tsconfig.electron.json` | 0 | clean |
| 4 | `eslint .` | 0 | clean |
| 5 | `vitest run` | 0 | **38 files, 644 tests passed** (baseline 2.3.0: 37 files, 636; +8 new in `release300.test.ts`) |
| 6 | `npm run build` (clean + typecheck + vite build + tsc electron) | 0 | ok |
| 7 | `npm audit --omit=dev` | 0 | 0 vulnerabilities |
| 8 | `npm audit` | 0 | 0 vulnerabilities |
| 9a | `smoke:electron` (Xvfb + Openbox) | 0 | 31/31 |
| 9b | `smoke:escape` (needs xdotool) | 0 | 20/20 |
| 9c | `smoke:a11y` | 0 | 10/10 |
| 9d | `smoke:recovery` | 0 | 24/24 |

Process notes (not hidden): my first Vitest run after adding tests passed, but `tsc` then failed on my new test file (read-only `killed` property) and ESLint failed on a misplaced `eslint-disable` comment; both were mistakes in my own new code, fixed, and the whole sequence was re-run. The first smoke attempts failed because `playwright`, `openbox` and `xdotool` were not installed; they were installed and the suites re-run unchanged. No test was deleted, no assertion weakened. The five older version-pin tests were widened from 2.x to 2.x/3.x (NOC-300-04).

Regression tests for every fixed defect: NOC-300-01/02/03 in `src/__tests__/release300.test.ts`; I did not re-run them against the old code (no git history), but the pre-fix behaviour was observed directly with a probe (5025 s, 770 s, bidi characters kept) and by the existing 1.9.1 test that asserts the old give-up behaviour.

Not run: Parts 10-11 measurement tasks, Windows build, any real Spotify test. Part 12 items 10-17 (window lifecycle, IPC security, library, recovery, parser, sync, constellation, accessibility) are covered only by the existing suites listed above, all passing.
