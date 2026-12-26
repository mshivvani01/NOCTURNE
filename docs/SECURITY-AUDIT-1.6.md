# Security audit — 1.6.0, re-audited in 1.6.1 (static review + automated tests + real-Electron checks on Linux; not a penetration test)
| Area | Result |
|---|---|
| Electron settings (contextIsolation, sandbox, no nodeIntegration, webSecurity, no webview, devTools off in prod) | Unchanged; asserted by tests |
| Fuses (RunAsNode, NodeOptions, NodeCliInspect off; OnlyLoadAppFromAsar on) | Verified on the built `NOCTURNE.exe` (`npm run verify:fuses`) |
| CSP / network | Unchanged: `connect-src 'none'`, all non-file requests blocked. 1.6 adds no network access |
| New IPC | `media-get` (invoke), `media-state-changed` (push), `lyrics-import` (invoke). Handlers require trusted sender (own window, top frame, own page) **and an empty payload**; the renderer cannot pass a path, command or option |
| Filesystem | Only via the native open dialog in the main process; one regular file, <=256 KB, `.lrc`/`.txt`, valid UTF-8, no NUL bytes; returns base name + text only, never the path; text is never executed or inserted as HTML (React text nodes only) |
| Child process | Fixed `powershell.exe` path, `shell:false`, constant script, no renderer input in the command line (only a validated integer PID), output length-capped and sanitised, helper killed on quit, exits if parent dies |
| Data from Windows | Treated as untrusted: control/bidi characters stripped, lengths and numeric ranges bounded at three layers |
| Credentials / audio / scraping | None: no OAuth, tokens, audio capture/loopback, `fetch`/WebSocket, or lyric scraping (grep-asserted in tests) |
| Privacy | Media metadata stays on the machine; imported lyrics in local storage only; nothing transmitted |
Residual risks: PowerShell dependency (policy-blockable); localStorage not encrypted; unsigned installer; Windows behaviour unverified.
`npm audit --omit=dev`: 0 vulnerabilities (run 2026-11-28).

## 1.6.1 re-audit
| Area | Finding | Status |
|---|---|---|
| Sender validation | Every handler (`close`, `minimize`, `toggle-maximize`, `window-state`, `app-info`, `media-get`, `lyrics-import`) calls `isTrustedSender` (own `webContents`, top frame, own page URL) and requires an empty payload. Unchanged. | OK (code review + `security.test.ts`) |
| Arbitrary channels / Node | Preload exposes exactly 9 fixed functions via one `exposeInMainWorld`; no `ipcRenderer`, no `require`, no `process`. Compiled `dist-electron/preload.js` requires only `electron`. Real Electron: renderer has no Node globals; the key list is asserted. | OK (tests + `smoke-electron.cjs` 31/31) |
| Media data into the renderer | **Fixed:** the preload previously copied the whole object after a structural check (`{...s}`) although the docs said it was sanitised again. It now rebuilds the state field by field (whitelist, enum/number/length checks). A test evaluates the preload's code and requires it to equal `sanitizeMediaState` on 6 samples. | Fixed in 1.6.1 |
| Lyrics-import response | **Fixed:** the response was only duck-typed in the renderer. It is now validated in the preload and again in the renderer (`parseLyricsImportResponse`): known shapes only, unknown fields dropped, `kind` must match the extension, base name only (no separators), bounded text/error length. | Fixed in 1.6.1 |
| Lyrics file content | **Fixed:** control characters were not handled. Imported text now has CRLF/CR/NEL/LS/PS normalised and C0/C1 controls, zero-width space, LRM/RLM, bidi embedding/override/isolate controls and BOM removed; ZWJ/ZWNJ are preserved (needed for Tamil/Indic/Persian). Text that is mostly control characters is rejected. | Fixed in 1.6.1 |
| Lyrics file read | **Hardened:** extension is checked before opening; one file handle is used for `stat` + read (no check-then-open race); at most limit+1 bytes are read; non-regular files (directories, FIFOs) are rejected; read errors return a generic message without the path. | Hardened in 1.6.1 |
| Renderer-supplied paths | None. The channel takes no arguments; the path comes only from the native dialog in the main process and never leaves it. | OK (`smoke-import.cjs`: response contains no path) |
| Subscriptions | `onWindowState` / `onMediaState` return a function that removes exactly that listener; `useMusicSession` calls it (plus `session.dispose()`) on unmount. | OK (code review) |
| Process shutdown | `quitApp()` and the `armForceQuit` path call `mediaProvider.stop()` (kill). If the parent dies without cleanup, the helper polls the parent PID once per second and exits. **Not verified on Windows.** | Unverified on Windows |
Not audited: anything that only exists on Windows (the PowerShell run, SMTC, installer/uninstaller, SmartScreen, AppLocker/Constrained Language Mode behaviour).
`npm audit --omit=dev` re-run for 1.6.1 (2026-11-28): 0 vulnerabilities (`docs/test-logs/06-audit-prod.log`).
