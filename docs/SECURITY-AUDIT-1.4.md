# NOCTURNE 1.4.0 — Security & dependency audit

Environment: Linux x64 container, Node 22.23.5, npm 10.9.9 (lockfile regenerated with npm 11), 2026-11-28.

## 1. Dependency audit
**Before (as supplied, 1.3.0):** `npm audit` → 6 moderate, all one advisory chain: minimatch DoS via globparts amplification
(GHSA-g3hv-75wg-m249, affected `7.0.0 – 11.0.0`). Production dependencies (react, react-dom, framer-motion) were already clean.

Root cause: electron-builder 26.18 → `app-builder-lib` requires `minimatch ^10.2.5`, and `@electron/universal@2.0.3` requires
`minimatch ^9.0.3`; both resolved to affected versions (10.2.6, 9.0.9). The other 4 findings (`dmg-builder`, `electron-builder`,
`electron-builder-squirrel-windows`, `app-builder-lib`) were only transitive "depends on vulnerable" reports. Latest `@electron/universal`
(3.0.6) is outside the range declared by app-builder-lib, and npm's suggested fix (`--force`) is a **downgrade to electron-builder 24.13.3**
— rejected (requirement: keep electron-builder 26.18).

**Fix applied:** two targeted overrides in `package.json`:
```json
"overrides": { "minimatch@^10.2.5": "^11.0.9", "minimatch@^9.0.3": "^11.0.9" }
```
Only the two vulnerable requesters are redirected (minimatch 11.0.1+ is fixed; 11.0.9 supports Node 20/22, same `require('minimatch').minimatch` API
used by app-builder-lib and @electron/universal). A first, broader override also hit `glob@7`/`@electron/asar` (which need minimatch 3) and was discarded.
minimatch 3.1.5 and 5.1.9 remain in the tree; they are outside the advisory range.

**After:** `npm audit` → **0 vulnerabilities**; `npm audit --omit=dev` → **0 vulnerabilities**. Electron-builder stays 26.18.0.
The installer was built with the overridden minimatch 11.0.9 and completed (this exercises app-builder-lib's file matching; it does not exercise every code path of
@electron/universal, which is macOS-universal-only and unused here).
No *unavoidable* advisories remain. Residual risk: overrides are a maintenance item — remove them once electron-builder ships updated ranges.

## 2. Electron configuration (unchanged, re-verified by unit tests in `src/__tests__/security.test.ts`)
contextIsolation, sandbox, no nodeIntegration (also workers/subframes), webviewTag off, devTools only with the dev URL, frozen 2-call preload,
IPC sender validation, navigation/redirect/window.open blocked, network cancelled except file/data/blob, permissions/downloads denied,
CSP with `connect-src 'none'`, no inline script/style. Electron 45.5.0.

## 3. Fuses — verified on the built Windows exe (`node scripts/verify-fuses.cjs release/win-unpacked/NOCTURNE.exe`)
| Fuse | State |
|---|---|
| RunAsNode | disabled ✔ |
| EnableNodeOptionsEnvironmentVariable | disabled ✔ |
| EnableNodeCliInspectArguments | disabled ✔ |
| OnlyLoadAppFromAsar | enabled ✔ |
| GrantFileProtocolExtraPrivileges | enabled (required — app loads `file://`; disabling breaks startup, tested in 1.3) |
| EnableEmbeddedAsarIntegrityValidation | disabled (see below) |

## 4. Embedded ASAR integrity validation
- The default Windows exe already carries the `ElectronAsar` resource (asar header hash written by electron-builder), but the fuse that makes Electron *enforce* it is off.
- `npm run dist:hardened` produces a build with the fuse on. Verified on Linux: it builds and `verify-fuses` reads the fuse as enabled.
- **Not verified:** a Windows exe cannot be executed here, so it is unknown whether the hardened build starts correctly. Per the release rule (only enable fuses after testing the packaged app), **it stays off by default**.
- To promote it: run `npm run dist:hardened`, run `scripts\verify-windows.ps1` against it on Windows, then set the fuse to `true` in `package.json` and `scripts/verify-fuses.cjs`.
- Note: integrity validation protects against tampering with `app.asar` only; the exe itself is unsigned.

## 5. Other findings / open items
- Installer and exe are **not code-signed** → SmartScreen warning. Needs a certificate (not available).
- `GrantFileProtocolExtraPrivileges` stays on by design; mitigated by CSP, blocked navigation and request filtering.
- Windows installer was assembled on Linux without Wine (`scripts/no-wine-preload.cjs`: uninstaller extracted statically by electron-builder's own `UninstallerReader`); a normal `npm run dist` on Windows is the canonical path and should be used for the final signed release.
