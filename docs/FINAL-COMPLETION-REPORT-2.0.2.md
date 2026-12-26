# NOCTURNE 2.0.2 - completion report (PARTIAL RELEASE)

Stabilisation release. Not complete: Windows acceptance, installer and several UI/runtime checks are BLOCKED or NOT DONE. Logs: docs/test-logs-2.0.2/.

## Verified (Linux, Node 22.23.5; none of this is Windows)
| Check | Result |
|---|---|
| npm ci (lockfile) | pass |
| tsc renderer | 5 errors in 2.0.1 (test-only type issue) -> 0 |
| tsc electron | 0 |
| ESLint | 0 errors, 0 warnings |
| Vitest | 2.0.1: 495/496 (stale version assertion) -> 554/554, 30 files |
| Production build | pass |
| npm audit (prod and full) | 0 vulnerabilities |
| Electron smoke (Xvfb + openbox, built app) | 31/31 |

## Changes
- libraryBackup.ts: validateBackupBytes return type no longer includes "canceled".
- Version 2.0.2; version assertions in tests made version-agnostic (package.json and lock must match).
- lyricsLibrary.ts: if unreadable data cannot be set aside, saving is refused (writeProtected) and the original is untouched; undo snapshot freed first to make room; >200 entries backed up in full; remove()/associate() roll back and return a result.
- UI: LibraryPanel recovery notice, snapshot state instead of eslint-disable block; SettingsPanel reports failed delete.
- electron/atomicWrite.ts: backup and diagnostics saves are temp+fsync+rename.
- diagnosticsExport.ts: rejects forward-slash drive, UNC, file://, /Users, /home, %VAR%, control characters.
- main.ts: sender validated before payload parsing on lyrics channels. preload: providers list filtered to plain objects.
- 58 new tests (src/__tests__/stabilization202.test.ts); 6 fail against the 2.0.1 library (docs/test-logs-2.0.2/04c-*).
- scripts/smoke-electron.cjs: expected preload key list updated; scripts/bench `as any` removed.

## NOT DONE / BLOCKED
- Windows 10/11 acceptance (Spotify desktop/Store, metadata, position, pause/seek/track change, installer, upgrade, uninstall, Spotify survives close): BLOCKED, no Windows hardware.
- Windows installer: not built.
- Phase 6 not done: Settings/Library/Import/Diagnostics panels not driven at runtime, console/CSP errors not inspected, keyboard/focus not tested (no focus management seen in code), render performance not measured.
- Fuse grantFileProtocolExtraPrivileges not set (untested change).
- Single-slot corrupt-data backup (a second event overwrites an earlier aside-copy).
- Rule-specific eslint-disable no-control-regex remain on intentional control-character regexes (single line each); scripts/ is excluded from ESLint.

## SUSPECTED DEFECT (unverified)
main.ts arms a 2.5 s force-quit timer (armForceQuit) on every Escape keypress via before-input-event and nothing cancels it. Pressing Escape to close a panel may quit the app ~2.5 s later. Not reproduced; test first, then fix.
