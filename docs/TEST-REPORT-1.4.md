# NOCTURNE 1.4.0 — Test report

## Environment
Linux x64 container (kernel 6.18), Node 22.23.5, npm 10.9.9, Electron 45.5.0, electron-builder 26.18.0, 2026-11-28.
**No Windows machine was available. No Windows test below was executed.**

## A. Automated verification — actually executed
| Command | Result |
|---|---|
| `npm ci` | OK, 0 vulnerabilities |
| `npm run typecheck` | OK (renderer + electron) |
| `npm test` | **7 files / 92 tests passed** (10.6 s) |
| `npm run build` | OK (Vite 7.3.8: 397 modules, JS 286.7 kB / 95.4 kB gzip) |
| `npm run dist` | **FAILED in this container**: electron-builder runs the NSIS stub under Wine and Wine 9.0 crashes here (`free(): invalid pointer` while creating a prefix). Environment limitation, not a project defect. |
| `npm run dist:linux-nowine` | **OK** → `release/NOCTURNE-Setup-1.4.0.exe` (121,833,590 bytes, SHA-256 `a9caa92285037358894f0ee09474e7d1cfd18ffbb874c053397829fbd0bab9f4`; SHA changes per build) |
| `npm audit` / `npm audit --omit=dev` | 0 / 0 vulnerabilities |
| `npm run verify:fuses` (on Windows exe) | 6/6 as expected |

## B. Installer static inspection — executed (Linux, no execution of the .exe)
- `file`: PE32 Nullsoft Installer self-extracting archive. `NOCTURNE.exe`: PE32+ x86-64.
- exe version resources: ProductName/FileDescription `NOCTURNE`, CompanyName `Pixel & Co`, FileVersion `1.4.0`; icon group resource present.
- `build/icon.ico`: valid, sizes 16/32/48/64/128/256.
- Configured (package.json `build.nsis`): not one-click, directory selectable, per-user with elevation allowed, desktop shortcut always, Start-menu shortcut, name NOCTURNE, app data deleted on uninstall, run after finish.
- These are *configuration* facts; whether the installer behaves that way on Windows is **untested**.

## C. Windows tests — NOT EXECUTED
Status of every requested item; run `scripts\verify-windows.ps1` on Windows 10/11 x64 (it now also checks Spotify survival, shortcuts, registry/startup/scheduled-task absence, uninstall residue, and writes `release\windows-verification-1.4.0.txt`).

| Item | Status |
|---|---|
| Fresh installation | NOT RUN |
| Application launch | NOT RUN (Linux/Xvfb smoke of the packaged *Linux* build passed in Phase 1.3; not a Windows result) |
| Full-screen display | NOT RUN |
| Constellation animations | NOT RUN on Windows (layout/timeline logic covered by unit tests) |
| Word timing | NOT RUN on Windows (timeline engine covered by unit tests) |
| Escape key | NOT RUN on Windows (handler present in renderer + main; unit-tested policy only) |
| Close button | NOT RUN |
| Closing without stopping Spotify | NOT RUN. By design the app has no Spotify code and never touches other processes; the script's check is the real test. |
| Uninstallation | NOT RUN |
| Reinstallation | NOT RUN |
| No automatic Windows startup | NOT RUN. Code review: no `setLoginItemSettings`, no tray, no startup shortcut in NSIS config. |
