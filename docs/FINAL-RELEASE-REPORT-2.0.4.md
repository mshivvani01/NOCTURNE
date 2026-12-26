# Final release report 2.0.4 — PARTIAL, NOT a verified Windows release

| Item | Implemented | Automated | Linux runtime | Windows runtime | Real Spotify |
|---|---|---|---|---|---|
| Escape watchdog fix | yes | yes (fake timers) | **yes, real keys, negative control** | no | n/a |
| Window max/min/restore/sync | yes | partly | **yes (31/31 with a WM)** | no | n/a |
| Dialog focus (trap/restore) | **yes (new)** | wiring only | **yes (10/10)** | no | n/a |
| Library rotation | yes | yes | no | no | n/a |
| SMTC + Spotify | yes (since 1.6-1.9) | mocked only | no | **BLOCKED** | **BLOCKED** |
| Lyrics-to-constellation journey | yes | unit-level | no | **BLOCKED** | **BLOCKED** |
| Installer / shortcuts / uninstall / fuses | config only | no | no | **BLOCKED** (no installer exists) | n/a |
| Performance | n/a | n/a | **not measured** | not measured | n/a |
| Contrast, screen reader, reduced motion, min size, overflow | partly | no | not audited | not audited | n/a |
| In-app recovery UI for rotated copies | **no** (recommended) | n/a | n/a | n/a | n/a |

**No Windows installer was built; `release/NOCTURNE-Setup-2.0.4.exe` does not exist.** Build instructions: `WINDOWS-MANUAL-VERIFICATION-2.0.4.md`. The app is not code-signed.

## Percentages (estimates, stated basis)
- **A. Implementation completeness: ~85%.** Everything requested exists except the recovery UI, and Windows-only items are untested rather than known-working.
- **B. Automated verification completeness: ~60%.** Typecheck, lint, 578 tests, build, audits and 61 Linux runtime checks pass; perf, accessibility depth, security fuses and packaging checks are missing.
- **C. Real Windows and Spotify acceptance: 0%.** Nothing was run on Windows or with Spotify.

## Remaining defects / gaps
Recovery UI for rotated copies; contrast, reduced-motion, screen-reader, min-size and overflow audits; performance measurement; all Windows and Spotify acceptance; fuses verification; code signing.
Environment note: the Linux smoke tests need a window manager (Openbox) and, for Escape, xdotool.
