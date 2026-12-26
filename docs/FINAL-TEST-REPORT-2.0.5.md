# NOCTURNE 2.0.5 — Test report (Linux, partial)

Environment: Linux, Node/npm in the authoring sandbox. Commands were actually run on the final source tree.

| Check | Result |
|---|---|
| `npm ci` (run with `--ignore-scripts`, so the Electron binary was not downloaded) | completed |
| `npm run typecheck` (renderer + electron) | 0 errors |
| `npx eslint .` | 0 errors |
| `npx vitest run` | **33 files, 586/586 tests passed** (578 existing + 8 new) |
| `npm run build` | succeeded (Vite + electron tsc) |
| `npm audit --omit=dev` / `npm audit` | 0 vulnerabilities / 0 vulnerabilities |

## NOT run
- Electron runtime smoke tests (`smoke:electron`, `smoke:escape`, `smoke:a11y`): **not run**. The Electron binary and X11/xdotool environment were not set up this session. The 2.0.4 results (61 runtime checks) do not carry over to 2.0.5 automatically.
- Windows build, NSIS installer, fuse verification on a packaged exe: **not run (BLOCKED)**.
- Performance measurement (100/1,000/5,000 entries, CPU, memory): **not run**.
- Automated accessibility scan, contrast check, screen-reader check: **not run**.
