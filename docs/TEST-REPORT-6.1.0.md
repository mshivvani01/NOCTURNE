# NOCTURNE 6.1.0 Verification & Test Report

**Date:** 2026-12-15  
**Host Environment:** Linux x64 (`6.12.105+`), Node.js `v22.14.0`, Electron `45.5.0`, Xvfb + Openbox (`1920x1080x24`)

## 1. Automated Verification Summary

| Check | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Check | `npm run typecheck` | PASS | `tsc --noEmit` clean for renderer & Electron main/preload |
| ESLint | `npm run lint` | PASS | Zero warnings or errors |
| Unit & Integration Suite | `npm test` (`vitest run`) | PASS | 56 passed, 1 skipped (Windows-only); 884 passed, 6 skipped (890 total) |
| Language Eval (`[EVAL-500]`) | `vitest` (`languageEval500.test.ts`) | PASS | 1,040 samples: 100.00% precision, 100.00% recall, 0.00% FAR/FRR, 0/200 mixed leaks, 0.407 ms/sample |
| V6.1 Visuals & Settings | `vitest` (`v610Visuals.test.ts`) | PASS | 3/3 tests passed (settings defaults/sanitization, engine layout/emphasis, component wiring) |
| Production Dependency Audit | `npm run audit:prod` | PASS | 0 vulnerabilities in production dependencies |
| Electron Runtime Smoke Test | `node scripts/smoke-electron.cjs` (Xvfb + Openbox) | PASS | **33/33 checks passed**, 0 failed, 0 blocked |
| Electron Fuses Verification | `npm run verify:fuses` | PASS | `RunAsNode=disabled`, `EnableNodeOptions=disabled`, `EnableNodeCliInspect=disabled`, `OnlyLoadAppFromAsar=enabled` |

## 2. Packaged Windows Artifacts (6.1.0)

- `release/NOCTURNE-Setup-6.1.0.exe`: `122,880,962` bytes
- `release/NOCTURNE-6.1.0-Portable.exe`: `110,543,219` bytes
- Embedded `app.asar` `package.json` version verified as `6.1.0`.

## 3. Remaining Blockers (Honest Disclosure)

- **Live Windows 10/11 + Spotify Desktop SMTC Acceptance**: Not executed on this Linux x64 build host. Must be run on a real Windows 10/11 machine using `VERIFY-NOCTURNE-WINDOWS.ps1` with Spotify Desktop playing real English and non-English/mixed tracks.
- **Authenticode Code Signing**: Executables are unsigned (`no code signing certificate configured, signing is skipped`), so Windows SmartScreen will prompt on first launch until signed with an EV/OV certificate.
