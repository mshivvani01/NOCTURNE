# Test report 2.0.3 (Linux only)
Environment: Linux container, Node via npm, Electron 45 under Xvfb. Logs in `docs/test-logs-2.0.3/`.

| Command | Result |
|---|---|
| `npm ci` | success |
| `npm run typecheck` (renderer + electron) | 0 errors |
| `npm run lint` | passes |
| `npx vitest run` | **31 files, 570 passed, 0 failed, 0 skipped** (2.0.2: 554; +16 new) |
| `npm run build` | passes |
| `npm audit --omit=dev` / `npm audit` | 0 vulnerabilities / 0 vulnerabilities |
| `node scripts/smoke-electron.cjs` under Xvfb **without a window manager** | 27/31; the 4 failures are maximize/minimize checks that need openbox (not installed). Not a Windows test and not a regression analysis. The bridge whitelist check was updated for the new function and passes. |
| `electron-builder --win` | **not run** (no Windows/Wine) |

Existing tests changed (deliberately, not weakened): IPC handler count 14->15, preload send count 4->5, bridge key list +`notifyEscapeHandled`.
Classification: automated tests = Vitest; mocked integration = fake timers/in-memory storage; Linux smoke = Xvfb; physical Windows = none; manual Spotify = none.
