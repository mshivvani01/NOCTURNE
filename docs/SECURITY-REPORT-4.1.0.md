# NOCTURNE 4.1.0 Security Report

- **Production Dependencies (`npm audit --omit=dev`)**: `0` vulnerabilities.
- **Full Tree (`npm audit`)**: `12` advisories (`1` low, `10` moderate, `1` high, `0` critical) confined to dev/build tooling (`eslint`/`electron-builder` transitive dependencies).
- **Electron Fuses (`npm run verify:fuses` on `release/win-unpacked/NOCTURNE.exe`)**:
  - `RunAsNode`: disabled (PASS)
  - `EnableNodeOptionsEnvironmentVariable`: disabled (PASS)
  - `EnableNodeCliInspectArguments`: disabled (PASS)
  - `OnlyLoadAppFromAsar`: enabled (PASS)
  - `GrantFileProtocolExtraPrivileges`: enabled (PASS)
  - `EnableEmbeddedAsarIntegrityValidation`: disabled (PASS, expected)
- **Privacy & Network**: Zero lyrics-provider network requests occur before explicit onboarding consent (`autoDiscovery: false` by default). No Spotify credentials, private Spotify endpoints (`spclient.wg.spotify.com`, `sp_dc`), or token extraction exist (verified by `release400.test.ts`).
- **Renderer Hardening**: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`, strict CSP, validated IPC payloads.
