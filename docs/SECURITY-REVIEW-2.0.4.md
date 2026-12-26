# Security review 2.0.4 (static + automated; no packaged-exe checks)
Reviewed via the existing `security.test.ts` and source inspection; **no control was weakened**. 2.0.4 changes: a renderer-side focus hook (no IPC, no new privileges), smoke scripts (dev only). The 2.0.3 addition remains one no-payload IPC channel (`nocturne:escape-handled`) that goes through `isTrustedSender` and `isEmptyPayload` like every other handler (test asserts 15/15).

| Control | Evidence |
|---|---|
| contextIsolation on, sandbox on, nodeIntegration off, webSecurity on, webview off | asserted by security.test.ts |
| Preload bridge frozen, minimal, exact key list | security.test.ts + smoke-electron (runtime) |
| Sender / top-frame / URL validation, payload validation | security.test.ts; code in main.ts |
| Navigation / window.open / webview denied | main.ts; runtime: network blocked check passes |
| Network, permissions, downloads blocked | main.ts hardenSession; runtime fetch blocked |
| Strict CSP | security.test.ts |
| Safe import/backup handling, redacted diagnostics | libraryBackup/lyricsFile/diagnosticsExport tests |
| Dependency audit | 0 vulnerabilities (prod and full) |
| **Electron fuses** | config present in package.json; **not verified** (`verify:fuses` needs the packaged Windows exe) |
| No secrets in bundles / telemetry | no new network code; no secret scan performed this session |
