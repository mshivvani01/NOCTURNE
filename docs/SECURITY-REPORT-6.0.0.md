# NOCTURNE 6.0.0 Security Report

## Dependency Security

- **`npm run audit:prod` (`npm audit --omit=dev`)**: **0 vulnerabilities** (`exit 0`).
- **Full tree (`npm audit --json`) after non-breaking `npm audit fix`**: **11 advisories** (`0` critical, `1` high in `tar`, `10` moderate in `glob`/`rimraf`/`temp`/`@electron/asar`/`electron-builder` chain, `0` low — `minimatch` resolved). All 11 remaining advisories are confined to development/packaging tooling (`electron-builder` build chain) and are not shipped in the distributed `app.asar` runtime; resolving `glob` automatically would force-downgrade `electron-builder` to `25.1.8`.

## Electron Fuses (`npm run verify:fuses`)

Verified against `release/win-unpacked/NOCTURNE.exe`:

| Fuse | State | Status |
| --- | --- | --- |
| `RunAsNode` | disabled | PASS |
| `EnableNodeOptionsEnvironmentVariable` | disabled | PASS |
| `EnableNodeCliInspectArguments` | disabled | PASS |
| `OnlyLoadAppFromAsar` | enabled | PASS |
| `GrantFileProtocolExtraPrivileges` | enabled | PASS |
| `EnableEmbeddedAsarIntegrityValidation` | disabled | PASS |

## Runtime & Packaging Security

- **Electron Smoke Verification**: Verified in live `Electron 45.5.0` that preload exposes only the 17 whitelisted API methods, `require`/`process`/`module` are `undefined` in renderer, and renderer `fetch('https://example.com')` is blocked by CSP.
- **ASAR Inspection**: `release/win-unpacked/resources/app.asar` contains 655 entries, `package.json` (`name: "nocturne"`, `version: "6.0.0"`, `main: "dist-electron/main.js"`), `dist/index.html`, and `dist-electron/main.js`.
- **Code Signing**: Executables are unsigned (no Authenticode certificate configured in this Linux build environment).
