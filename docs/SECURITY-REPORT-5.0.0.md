# NOCTURNE 5.0.0 Security Report

## Dependency Audit

- `npm run audit:prod`: **0 vulnerabilities** in production runtime dependencies (`exit 0`).
- `npm audit --json` (full tree including dev/build tooling): 12 total advisories (`0` critical, `1` high, `10` moderate, `1` low), confined to development/build dependencies.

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

## Privacy & Packaging Integrity

- Online LRCLIB discovery remains disabled until explicit one-time onboarding consent.
- ASAR inspection confirmed `release/win-unpacked/resources/app.asar` contains 655 entries, `package.json` (`name: "nocturne"`, `version: "5.0.0"`, `main: "dist-electron/main.js"`), `dist/index.html`, and `dist-electron/main.js`.
- Windows executables are unsigned (no code-signing certificate configured in this Linux build environment).
