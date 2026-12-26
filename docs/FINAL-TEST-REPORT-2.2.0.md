# Final test report 2.2.0 (actual commands, Linux, no custom runners)

| # | Command | Result |
|---|---|---|
| 1 | `npm ci` | OK |
| 2-3 | `npm run typecheck` (renderer + Electron) | OK, no errors |
| 4 | `npx eslint .` | OK, no output |
| 5 | `npx vitest run` (real Vitest 4.1.12) | 36 files, **631 / 631 passed** |
| 6 | `npm run build` | OK |
| 7 | `npm run audit:prod` | 0 vulnerabilities |
| 8 | `npm audit` | 0 vulnerabilities |
| 9 | `xvfb-run npm run smoke:electron` | **27 / 31 passed.** 4 FAILED: Maximize click, Minimize click, and two related window-state checks. These need a window manager (none installed here; the 2.0.4 notes document the same cause with Openbox). Not re-run with a WM, so unresolved. |
| - | `smoke:escape`, `smoke:a11y`, IPC runtime, perf harness | NOT run |

Tests changed: `release203.test.ts` (one assertion asserted the Defect A behaviour; updated to the new 5-deep history) and `recoveryUi210.test.ts` (version pin relaxed to any 2.x; exact 2.2.0 now in release220). No tests deleted; 18 added. The full suite was re-run after all changes (the final run is the 631-pass line above).
