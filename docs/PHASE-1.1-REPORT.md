# NOCTURNE Phase 1.1 — verification report

Environment: **Linux** container (Node 22.23.5, npm 10.9.9, Electron 45.5.0 run under Xvfb). **No Windows machine was available.**

## Commands actually run (Linux)
| Command | Result |
|---|---|
| `npm ci` | OK (clean tree, lockfile consistent) |
| `npm run typecheck` | OK, exit 0 |
| `npm test` | OK — 4 files, **44 tests passed** (baseline before changes: 14) |
| `npm run build` | OK — `dist/` (index.html, 1 JS ≈ 278 kB / 92 kB gz, 1 CSS) + `dist-electron/` (main, preload, security) |

## Electron runtime checks (Linux/Xvfb, production build, `--no-sandbox` because the container runs as root)
- Window launches, 1 window, fullscreen, frameless, title NOCTURNE.
- Renderer has `require`/`process`/`module` undefined; `window.nocturne` exposes only `requestClose`, `getAppInfo`.
- `fetch('https://example.com')` blocked by CSP; `location.href = 'https://example.com'` blocked (URL unchanged).
- Escape → process exits with code 0 (~1 s after keypress); × button → exit code 0.
- Strict CSP (no `unsafe-inline`) produced zero violations from the app itself.
- rAF measured 60 fps under software rendering.
- Dev mode (`vite` + `NOCTURNE_DEV_URL`, windowed): runs, dev panel present, window resized 900×600 → 1600×900 → 700×1000, re-layout correct, no console errors.
- Visual check: constellation, labels, glow, lines render as before.

## Windows packaging
- `electron-builder --win --x64 --dir` **succeeded on Linux**: `win-unpacked/NOCTURNE.exe`, asar contains dist, dist-electron, build/icon.png; fuses applied.
- Full NSIS installer **failed on Linux** at the Windows-resource-editing step (`spawn wine ENOENT`). This is an environment limit, not a verified product failure — build the installer on Windows.
- **Not tested on Windows:** installer UI, shortcuts, icon embedding, uninstall, startup behaviour, running the packaged exe.

## Known issues
1. Windows installer not built or tested (needs Windows or Wine).
2. Not code-signed → SmartScreen warning.
3. Dev-tool advisories remain in `npm audit` (Vite 5 / esbuild / Vitest 2 / tinypool, plus electron-builder transitive minimatch). `npm audit --omit=dev` reports **0**. They affect only the dev server/test runner, not the shipped app. Upgrading to Vite 7 + Vitest 4 hit an npm resolver crash in this environment and was reverted; try it on a dev machine.
4. `enableEmbeddedAsarIntegrityValidation` fuse left off (untestable here); can be enabled on Windows once the installer is verified.
5. Layout of 40–60+ words costs ~50–120 ms on the main thread when the sequence restarts or a resize settles (hidden behind the fade-out/at rest, but not worker-offloaded).
6. Position tests tolerate a few near-misses at 60 words on 1080p (pre-existing budget); 40-word layouts can still show rare line crossings.
7. 60 fps was measured under software rendering in Xvfb, not on real Windows GPU hardware.
