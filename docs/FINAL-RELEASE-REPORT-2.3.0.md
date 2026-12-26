# Final release report 2.3.0

**Release classification: Development Build.** This is a partial delivery of the 2.3.0 brief, not a Windows release.

## Scores (estimates, with what they mean)
- **A. Implementation completeness: ~20%.** Two real focus/keyboard defects found and fixed; recovery UI verified. Nothing changed in lyrics, SMTC, constellation, performance or packaging.
- **B. Automated verification: ~85% of the listed command set executed and green** (npm ci, 2x typecheck, ESLint, Vitest 636/636, build, 2x audit, smoke suites). Accessibility automation is keyboard/focus only.
- **C. Linux runtime verification: ~40%.** Real Electron: 31 + 20 + 10 + 24 + 17 smoke checks pass. Not run: long-session, memory, CPU, frame-rate, 30/60-minute, listener/loop-leak measurements, reduced-motion rendering, constellation sync against a live position source.
- **D. Real Windows + Spotify acceptance: 0%.** Not possible here.
- **E. Installer verification: 0%.** No installer exists; none was faked.

## Done
Window-smoke investigation (environment gap, 31/31 with a window manager); rendered recovery acceptance test; NOC-230-01 and NOC-230-02 fixed with regression tests; version 2.3.0 in package.json, lockfile, README, INSTALL, CHANGELOG; reports MASTER-AUDIT, ELECTRON-WINDOW-VERIFICATION, LIBRARY-RECOVERY-ACCEPTANCE, FINAL-TEST.

## Unresolved critical/high defects
None *known*. This is not a clean bill of health: large parts of the codebase were not read line by line.

## BLOCKED (needs Windows 10/11 x64 and Spotify Desktop)
Spotify SMTC acceptance (all items of phase 5); the full lyrics-to-constellation journey with a real player (phase 6); installer build + install/uninstall/data-preservation (phase 12); fuses check on the packaged exe; native window controls on Windows.

## NOT DONE on this machine (no report written, nothing invented)
Phase 4 lyrics acceptance beyond existing tests; phase 7 constellation acceptance (existing engine tests only); phase 8 full UI/contrast/screen-reader audit; phase 9 security audit refresh (existing security tests and the unchanged hardened config only); phase 10 performance (note `MAX_ENTRIES` = 200, so 1,000/5,000-entry libraries are outside the app's design); phase 13 user/troubleshooting/privacy guides refresh; a documentation audit report.

## Windows build instructions
```
npm ci && npm run typecheck && npm run lint && npm test
npm run dist                 # -> release\NOCTURNE-Setup-2.3.0.exe (not code-signed)
npm run verify:fuses         # after `npm run pack`
```
then follow `scripts/verify-windows.ps1` and the manual test plan.

## Known limitations
Unsigned installer; Spotify metadata relies on Windows SMTC only (never controls Spotify); remote lyrics providers remain disabled.
