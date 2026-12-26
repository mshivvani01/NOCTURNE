# NOCTURNE 1.5.0 — Security audit addendum (see SECURITY-AUDIT-1.4.md for the base audit)

Environment: Linux x64, Node 22.23.5, Electron 45.5.0. Windows behaviour is untested.

| Area | Result |
|---|---|
| webPreferences | unchanged: contextIsolation on, nodeIntegration off, sandbox on, webSecurity on, webviewTag off, devTools dev-only (asserted by unit test) |
| Preload surface | 6 functions, frozen, fixed literal channels (3 `send`, 2 `invoke`, 1 `on`); no `ipcRenderer`, no event objects, no Node (unit test + verified live in Electron: `Object.keys(window.nocturne)`) |
| Main IPC | 5 handlers; **each** checks sender = own window + top frame + own page URL and rejects any payload (unit test over main.ts source) |
| main → renderer | single `webContents.send` to the main window; preload forwards only a validated `{ maximized: boolean }` |
| Window actions | pure `windowControls.ts` (fake-window tests: minimize/maximize/restore/state sync/destroyed window); no `remote`, no `shell`, no new Electron APIs |
| Weakened settings | none: still not always-on-top/kiosk; navigation + network filtering + CSP unchanged (`style-src 'self'`: progress bar uses CSSOM, verified by running the production build) |
| Fuses (Windows exe, 1.5.0 build) | RunAsNode off, NodeOptions off, Inspect off, OnlyLoadAppFromAsar on, FileProtocolExtraPrivileges on (required), EmbeddedAsarIntegrity off — verified with `verify-fuses.cjs` |
| Dependencies | `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities. New dev-only packages: eslint 9, typescript-eslint 8, eslint-plugin-react-hooks 5, globals, @eslint/js |
| Music seams | interfaces only; no OAuth, no network code, no audio capture, no lyric scraping; `LyricsProvider.license` documents the "licensed / user-provided / built-in only" rule |
| Open | unsigned installer; ASAR-integrity fuse still off pending Windows testing; Windows runtime untested |
