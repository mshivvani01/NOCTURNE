# Security and privacy audit 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

## Read and confirmed (main process)
- BrowserWindow: `contextIsolation: true`, `nodeIntegration: false` (also workers/subframes), `sandbox: true`, `webSecurity: true`, no insecure content, no webview, `devTools` only with a loopback dev URL.
- IPC: every handler checks `event.sender === mainWindow.webContents`, the **main frame**, and that the frame URL is exactly the app's `dist/index.html` (or the loopback dev origin); no-payload channels reject any argument; payload channels parse strictly. The renderer never supplies a file path: open/save dialogs and reads/writes are in the main process. Reads use a single handle (stat + bounded read).
- Navigation: `setWindowOpenHandler` deny, `will-navigate`/`will-frame-navigate`/`will-redirect` guards, `will-attach-webview` blocked. Permissions, device permissions and downloads denied. All non-file/data/blob requests cancelled in production.
- CSP (`PRODUCTION_CSP`): `default-src 'self'`, `connect-src 'none'`, `object-src 'none'`, `frame-src 'none'`, no inline script/style.
- Child process: one fixed PowerShell script, `shell:false`, `windowsHide`, absolute system path, only an integer pid interpolated; helper output is length-bounded (16 KB line, 64 KB buffer), parsed as JSON, sanitised field by field.
- No Spotify credentials, no OAuth, no telemetry. **Correction to older wording:** `createRemoteProviders()` registers two online lyrics adapters (Musixmatch, LRCLIB) in the main process. Both are dormant unless an operator sets an explicit enable switch, an authorization reference and (Musixmatch) an API key through environment variables, so a stock install sends nothing, but network code **is** compiled in; the renderer itself cannot reach the network (CSP `connect-src 'none'` + request cancel). Provider terms/authorization were not verified and nothing was enabled.
- Diagnostics export is redacted and saved only through the main-process dialog.

## Changed
NOC-300-03 (sanitising spoofing characters on every path).

## Not verified / residual
- `electron/preload.ts` was not re-read line by line this pass; `security.test.ts` and existing suites cover it.
- Fuses: `runAsNode`, `enableNodeOptionsEnvironmentVariable`, `enableNodeCliInspectArguments` off and `onlyLoadAppFromAsar` on in the build config; **ASAR integrity validation off** (not enforceable/verifiable here). `scripts/verify-fuses.cjs` can only be meaningfully run on the Windows `NOCTURNE.exe`.
- `npm audit` (prod and full): 0 vulnerabilities on 2026-11-28; this is a point-in-time result.
- The installer is **not code-signed**.
- No penetration test, no network capture on Windows.
