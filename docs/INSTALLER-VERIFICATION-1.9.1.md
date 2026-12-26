# Installer verification (1.9.1)

**No installer was built for 1.9.1.** The sandbox had no npm registry access (so no `electron` / `electron-builder` binaries), and no Windows. Nothing here is a statement that the installer works.

## Configuration (checked by `security.test.ts` / `windows191.test.ts`, not by running the build)
| Item | Setting |
|---|---|
| Name / version | NOCTURNE / 1.9.1 (`package.json`, lockfile root) |
| Target | NSIS, x64 only |
| Icon | `build/icon.ico` (installer, uninstaller, header, app) |
| Install dir | per-user default, directory selectable, elevation allowed |
| Shortcuts | Desktop ("always") + Start menu |
| Autostart | none |
| Output name | `release/NOCTURNE-Setup-1.9.1.exe` (previous installers are never overwritten by the version-stamped name) |
| User data | **changed in 1.9.1:** `deleteAppDataOnUninstall: false`. Uninstalling or upgrading never removes the lyrics library (stored in the renderer's local storage inside the app's data folder under `%APPDATA%`). Trade-off: after an uninstall that folder remains; delete it by hand for a fully clean removal. Whether upgrade/uninstall behave exactly so is **unverified on Windows** |
| Fuses | RunAsNode off, NODE_OPTIONS off, `--inspect` off, OnlyLoadAppFromAsar on (verify with `npm run verify:fuses` after packaging) |

## Code signing
**The installer and the app are NOT code-signed** (no certificate configured, `publish: null`). Windows SmartScreen may warn. This document does not tell anyone to bypass that warning; obtain a signing certificate (e.g. an OV/EV code-signing certificate) and configure electron-builder before wide distribution.

## Native modules / architecture / runtime
No native Node addons and no runtime npm dependency beyond React/Framer Motion (bundled by Vite). The Windows media helper is the OS's own `powershell.exe` (Windows PowerShell 5.1 under `%SystemRoot%\System32`), run with `-NoProfile -NonInteractive -EncodedCommand`. x64 only; other architectures are not targeted or tested.

## Reproducible Windows build (to do on a Windows 10/11 x64 machine)
```powershell
# Node >= 22.12
npm ci
npm run typecheck; npm run lint; npm test
npm run build
npm run dist            # -> release\NOCTURNE-Setup-1.9.1.exe
npm run verify:fuses    # needs `npm run pack` output (release\win-unpacked)
Get-FileHash release\NOCTURNE-Setup-1.9.1.exe -Algorithm SHA256
```
Keep earlier installers; the version in the file name keeps them apart.

## Install / uninstall checks (TEST G)
All **not performed**. See `MANUAL-TEST-PLAN-1.9.1.md`.
