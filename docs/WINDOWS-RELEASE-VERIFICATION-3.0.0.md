# Windows release verification 3.0.0

**Status: BLOCKED. No Windows machine or Windows CI runner was available. No installer was built.** `release/NOCTURNE-Setup-3.0.0.exe` does **not** exist and none is delivered. A Linux build would not be proof of a Windows release, and a cross-build needs Wine, which is also absent.

| Step | Status |
|---|---|
| npm ci, typecheck, lint, tests, build, audits | Done on Linux (see FINAL-TEST-REPORT-3.0.0.md) |
| NSIS installer build | BLOCKED |
| Fuse verification of `NOCTURNE.exe` | BLOCKED |
| Install, Desktop/Start Menu launch, minimize/maximize/restore, Escape, Import, Library, Recovery, SMTC, uninstall, user-data preserved | BLOCKED |

## Exact steps on Windows 10 1809+ / 11 x64 (Node >= 22.12)
```powershell
cd NOCTURNE-3.0.0
npm ci
npm run typecheck; npm run lint; npm test
npm run dist                      # -> release\NOCTURNE-Setup-3.0.0.exe
npm run pack; npm run verify:fuses
Get-FileHash release\NOCTURNE-Setup-3.0.0.exe -Algorithm SHA256
```
`scripts/verify-windows.ps1` is a semi-automated checklist written for 1.7 (never run on Windows); it asks you to confirm visual items. The installer is unsigned; SmartScreen will warn.
