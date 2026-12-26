# NOCTURNE 4.1.0 Test Execution Report

| Check | Command | Exit Code | Result |
|---|---|---|---|
| TypeScript | `npm run typecheck` | `0` | Passed (`tsconfig.json` + `tsconfig.electron.json`) |
| ESLint | `npm run lint` | `0` | Passed (`0` errors, `0` warnings) |
| Unit & Integration Suite | `npm test` | `0` | **53 passed, 1 skipped** (`876 passed, 6 skipped` tests; skipped are Windows-only) |
| Production Build | `npm run build` | `0` | Passed (Vite + Electron tsc) |
| Windows Packaging | `ELECTRON_BUILDER_CACHE=/tmp/electron-builder-cache npm run dist:linux-nowine` | `0` | Built `NOCTURNE-Setup-4.1.0.exe` (117M) & `NOCTURNE-4.1.0-Portable.exe` (106M) |
| Electron Fuses | `npm run verify:fuses` | `0` | `6/6` PASS |
| Production Audit | `npm run audit:prod` | `0` | `0` vulnerabilities |
| Electron Smoke | `npm run smoke:electron` | `1` | Blocked (`playwright` optional module not installed) |
