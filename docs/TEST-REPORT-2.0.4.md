# Test report 2.0.4
Environment: Linux 6.18 container, Node v22.23.5, Electron 45.5.0, Xvfb + Openbox 3.6.1 + xdotool. **Not Windows.** Logs: `docs/test-logs-2.0.4/`.

| Command | Result |
|---|---|
| `npm ci` | success |
| `npm run typecheck` | 0 errors (renderer + electron) |
| `npm run lint` | passes |
| `npx vitest run` | 32 files, **578 passed**, 0 failed, 0 skipped (2.0.3: 570; +8 new in `release204.test.ts`) |
| `npm run build` | passes |
| `npm audit --omit=dev` / `npm audit` | 0 / 0 vulnerabilities |
| `smoke-electron.cjs` (Xvfb + Openbox) | **31/31** |
| `smoke-escape.cjs` (real xdotool keys) | **20/20**; negative control against a 2.0.2 build fails as expected |
| `smoke-a11y.cjs` | **10/10** |
| `electron-builder --win`, `verify:fuses`, perf harness | **not run** (no Windows / not meaningful under Xvfb) |

Regression tests for 2.0.4 fixes: focus-hook wiring (4 dialogs), smoke whitelist sync, smoke script presence. The focus behaviour itself is covered by the runtime script, not by Vitest (no DOM test environment is configured). No old test was removed or weakened.
Categories: automated (Vitest); Linux runtime (the three smoke scripts); mocked integration (existing media/playback suites); physical Windows: none; manual Spotify: none.
