# NOCTURNE 5.0.0 Test Report

## Automated Verification Summary

| Check | Command | Result | Details |
| --- | --- | --- | --- |
| TypeScript | `npm run typecheck` | PASS (`0`) | Renderer + Electron configs clean |
| Linter | `npm run lint` | PASS (`0`) | 0 errors, 0 warnings |
| Unit & Regression Suite | `npm test` | PASS (`0`) | 55 files passed, 1 skipped; 881 tests passed, 6 skipped |
| Production Build | `npm run build` | PASS (`0`) | Vite + `tsc -p tsconfig.electron.json` |
| Production Audit | `npm run audit:prod` | PASS (`0`) | 0 production vulnerabilities |
| Windows Packaging | `npm run dist:linux-nowine` | PASS (`0`) | NSIS + Portable `.exe` built |
| Electron Fuses | `npm run verify:fuses` | PASS (`0`) | 6/6 fuse checks passed |
| Electron Smoke | `npm run smoke:electron` | NOT RUN | Blocked on Linux container (`playwright` optional dependency not installed) |

## Skipped Tests Breakdown (6 total)

- `src/__tests__/acceptance310.test.ts`: 4 tests skipped because `pwsh` (PowerShell Core) is not installed on Linux.
- `src/__tests__/windowsOnly310.test.ts`: 2 tests skipped because `process.platform !== 'win32'`.

## V5.0.0 Regression Coverage

- `src/__tests__/v500Regressions.test.ts`: 4 regression tests covering Defects A, B, C, D and active Spotify session zero demo fallback.
- `src/__tests__/languageEval500.test.ts`: Evaluates all 1,040 samples in `src/data/evalDataset500.ts`.
