# NOCTURNE 6.0.0 Automated & Electron Runtime Verification Report

## Automated Pipeline Results

| Check | Command | Exit | Result |
| --- | --- | --- | --- |
| TypeScript | `npm run typecheck` | `0` | Renderer + Electron clean |
| ESLint | `npm run lint` | `0` | 0 errors, 0 warnings |
| Unit, Regression & Eval Suite | `npm test` | `0` | 55 files passed, 1 skipped; 881 tests passed, 6 skipped (31.78s) |
| Production Build | `npm run build` | `0` | Vite (1.85s) + Electron `tsc` clean |
| Production Audit | `npm run audit:prod` | `0` | 0 production vulnerabilities |
| Windows Packaging | `npm run dist:linux-nowine` | `0` | NSIS + Portable `.exe` built |
| Electron Fuses | `npm run verify:fuses` | `0` | 6/6 fuse checks passed |
| Electron Runtime Smoke | `xvfb-run ... node scripts/smoke-electron.cjs` | `0` | **33/33 checks passed, 0 failed, 0 BLOCKED** |

## Electron Runtime Smoke Test Coverage (`scripts/smoke-electron.cjs`)

Executed against the built `Electron 45.5.0` production bundle under `Xvfb` + `openbox` with isolated `--user-data-dir`:
- First-launch privacy onboarding modal display and dismissal
- Preload API whitelist (17 functions), zero Node globals in renderer, CSP blocks external renderer `fetch`
- Window launch maximized, titlebar drag vs. button/canvas no-drag regions, minimize/maximize/restore, resize -> canvas backing store recalculation
- Playback bar idle/play/pause/resume/Space/restart/completion/replay
- Clean exit (`0`) via Close button and `Escape` key

## Skipped Tests Breakdown (6 total)

- `src/__tests__/acceptance310.test.ts`: 4 tests skipped (`pwsh` PowerShell Core not installed on Linux).
- `src/__tests__/windowsOnly310.test.ts`: 2 tests skipped (`process.platform !== 'win32'`).
