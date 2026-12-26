# Library and recovery acceptance 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

## Executed
- Existing suites pass again: library, library192, library201, libraryView20, libraryBackup20, recovery161, recovery210, recoveryUi210, release230 (five-slot backup rotation, corruption detection, partial salvage, recovery preview, per-entry selection, merge-only, duplicates, undo, export/import, quota failure paths).
- `smoke:recovery` (real Electron, 24/24): recovery dialog focus containment, focus movement across steps, focus return.
- New this release: entry normalisation now strips display-spoofing characters from metadata (NOC-300-03), so restored entries are clean.
- Limits (read in code): 200 entries, 1.5 M characters total, 4 MB backup file, 5 backup slots.

## Not executed
- Persistence against the real Windows profile (`localStorage` in the packaged app) across install/uninstall; the uninstaller is configured `deleteAppDataOnUninstall: false` but was never run.
- Interrupted-write behaviour on a real disk beyond the unit-level simulations.
- Large-library timing (the 1,000/5,000-entry sizes in the brief are above the product limit).
