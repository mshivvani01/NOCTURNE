# NOCTURNE 2.1.0 — Final release report

## Final acceptance
| | |
|---|---|
| **A. Implementation completeness** | **Low.** One of the brief's 12 phases was worked (library recovery). Phases 3–8 and 10 were not started. |
| **B. Automated verification** | **Minimal.** Library/recovery logic tested under a stand-in runner; full suite, typecheck of UI, lint, build, audits and Electron tests **not run**. |
| **C. Real Windows acceptance** | **BLOCKED / not done.** |
| **D. Real Spotify acceptance** | **BLOCKED / not done.** No claim is made about SMTC behaviour. |
| **E. Installer verification** | **BLOCKED.** No installer was built; `release/NOCTURNE-Setup-2.1.0.exe` does **not** exist. |
| **F. Remaining defects** | See DEFECT-REGISTER-2.1.0.md (NOC-210-07, -08 open) plus everything un-audited. |
| **G. Classification** | **PARTIAL SOURCE RELEASE — NOT Windows Production Ready.** |

## Reports not produced as findings
`SPOTIFY-ACCEPTANCE`, `LYRICS-VERIFICATION`, `CONSTELLATION-VERIFICATION`, `SECURITY-AUDIT`, `ACCESSIBILITY-REPORT`, `PERFORMANCE-REPORT`, `WINDOWS-INSTALLATION-REPORT` (2.1.0) exist as one-page NOT PERFORMED notices so that nothing is implied.

## Build and install (on Windows 10/11 x64 with Node ≥ 22.12)
```
npm ci
npm run typecheck && npm run lint && npm test
npm run dist            # -> release\NOCTURNE-Setup-2.1.0.exe  (unsigned)
npm run verify:fuses
```
Then follow `scripts/verify-windows.ps1` and `docs/WINDOWS-MANUAL-VERIFICATION-2.0.4.md`. NOCTURNE only reads Spotify's Windows media session; it never starts or controls Spotify (design of 2.0.x; not re-verified here).
