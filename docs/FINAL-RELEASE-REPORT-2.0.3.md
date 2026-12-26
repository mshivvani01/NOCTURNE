# Final release report 2.0.3 — PARTIAL

## Defect matrix
| Item | Status |
|---|---|
| Escape force-quit timer (not cancelled on panel close) | Fixed; unit-tested; **not exercised in a real window with a panel open** |
| Backup overwritten on repeated corruption | Fixed and tested (rotation, 3 slots) |
| Version/doc consistency (README, INSTALL, package, lockfile, CHANGELOG) | Fixed. Historical reports (<=2.0.2) intentionally unchanged; `docs/` filenames for older versions kept |
| Toolchain (typecheck, lint, Vitest, build, audits) | Verified on Linux |
| Full UI runtime verification of every panel | Not done (Phase 4) |
| Keyboard/accessibility audit | Not done (Phase 5); existing behaviour preserved |
| Windows SMTC / Spotify verification | **BLOCKED** (no Windows machine, no Spotify) |
| End-to-end Spotify -> lyrics -> constellation | **BLOCKED** on Windows; engine logic covered by the existing 2.0.2 unit tests only |
| Performance (FPS/CPU/memory) | Not measured; **no performance claims are made** |
| Windows installer | **BLOCKED** (Linux, no Wine). Build on Windows: `npm ci && npm run dist` -> `release/NOCTURNE-Setup-2.0.3.exe`. Not code-signed |
| Security/privacy re-audit | Preserved: no security setting was changed; one new no-payload, sender-validated IPC channel. Full re-audit not done; see SECURITY-AUDIT-2.0.1 |
| Docs listed in Phase 13 | Written: ESCAPE-KEY-FIX, LIBRARY-RECOVERY, TEST-REPORT, this report. Not written: WINDOWS-VERIFICATION, INSTALLER-VERIFICATION, PERFORMANCE, SECURITY-AUDIT 2.0.3 (nothing to report beyond "blocked/not measured") |

## Scorecard (honest, unverified items not credited)
Desktop architecture 7/10 · Windows SMTC 0/15 verified (implemented, unverified) · Playback sync 8/15 (unit-tested only) · Lyrics system 11/15 · Constellation 8/15 (unmeasured) · UI/UX 6/10 · Security 4/5 · Performance 1/5 · Automated testing 4/5 · Windows packaging 0/5. **Total ~49/100.** The Windows-dependent categories cap the score; this is not a release-ready Windows build.

## Known remaining risks
See `docs/KNOWN-ISSUES-2.0.2.md`. New: rotated corrupt copies have no in-app restore UI.
