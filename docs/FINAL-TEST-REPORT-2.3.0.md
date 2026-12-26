# Final test report 2.3.0

Environment: Linux (Ubuntu 24.04 container), Node 22, npm 10.9, Xvfb + Openbox for runtime tests. Real project toolchain only (no custom runner, no node:test). Each command was run from a clean `rm -rf node_modules dist dist-electron` state in one script; logs captured.

| # | Command | Exit | Result |
|---|---|---|---|
| 1 | `npm ci` | 0 | OK |
| 2-3 | `npm run typecheck` (renderer + Electron) | 0 | no errors |
| 4 | `npx eslint .` | 0 | no findings |
| 5 | `npx vitest run` (Vitest 4.1.12) | 0 | 37 files, **636 / 636 passed** |
| 6 | `npm run build` | 0 | OK |
| 7 | `npm run audit:prod` | 0 | 0 vulnerabilities |
| 8 | `npm audit` | 0 | 0 vulnerabilities |
| 9-10 | `smoke:electron` (runtime + window state) | 0 | 31/31 |
| - | `smoke:escape` | 0 | 20/20 |
| - | `smoke:a11y` | 0 | 10/10 |
| - | `smoke:recovery` (new) | 0 | 24/24 |
| - | `node scripts/smoke-import.cjs` (real import IPC path) | 0 | 17/17 |

Items 11-16 of the brief's list (IPC security, library, recovery, lyrics, playback, constellation) are the existing Vitest files (security.test.ts, library*.test.ts, recovery*.test.ts, lyrics*.test.ts, playback*.test.ts, constellation.test.ts, ...) inside the 636. Item 17 (accessibility) is smoke:a11y + the focus checks in smoke:recovery: keyboard focus only, **no contrast or screen-reader testing**.

Changes to tests: +5 in release230.test.ts; `release220.test.ts` version pin relaxed to any 2.x (exact 2.3.0 asserted in release230). No test deleted, no assertion weakened apart from that version pin. Failing-first evidence: smoke:recovery failed 20/21 before NOC-230-01 was fixed.

Limitations: Linux only; Electron headless under Xvfb with `--no-sandbox --disable-gpu`; the Vitest environment is `node` (no DOM), so React components are covered by the real-Electron smoke tests, not unit-rendered. No Windows, no Spotify, no installer. The final suite was run after all code changes.
