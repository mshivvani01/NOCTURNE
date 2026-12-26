# NOCTURNE 1.5.0 — Test report

Environment: Linux x64 container (kernel 6.18), Node 22.23.5, npm 10.9.9 (lockfile resolved with npm 11), Electron 45.5.0, Xvfb + openbox (window manager), software rendering, 2026-11-28.
**No Windows machine was available; nothing below was executed on Windows.**

## Commands actually executed (final tree, from a clean `node_modules`)
| Command | Result |
|---|---|
| `npm ci` | OK, 0 vulnerabilities |
| `npm run typecheck` | OK |
| `npm run lint` | OK (0 errors, 0 warnings) |
| `npm test` | **11 files, 133 tests passed** (was 92; +41) |
| `npm run build` | OK (JS 291.8 kB / 96.9 kB gzip) |
| `npm audit` / `--omit=dev` | 0 / 0 |
| `npm run dist` | **fails in this container** (Wine crashes: `free(): invalid pointer`) — environment limitation, same as 1.4 |
| `npm run dist:linux-nowine` | OK → `release/NOCTURNE-Setup-1.5.0.exe`, 121,836,016 bytes, SHA-256 `9fc99f23ab5ebb6032719aba4e3dc978237ad6b8901768ed8899f5afc4abb66f` |
| `verify-fuses.cjs` on the Windows exe | 6/6 as expected |
| `scripts/smoke-electron.cjs` (real Electron, built app) | **31/31 checks passed** |

## New unit tests (41)
- Window controls (`windowControls.test.ts`, 8): minimize, maximize, restore, double toggle, state pushes incl. changes made outside the button, unsubscribe, destroyed window, state validation.
- Playback (`playback.test.ts`, 15): idle does not advance, play, pause freezes clock/words without reset, resume continues, toggle, restart from every state, progress monotonic and ≤1, speed, NaN/negative steps, completion (once, no loop), replay, helpers.
- Window modes / rendering (`windowModes.test.ts`, 10): restored/maximized/1440p/4K/laptop/small canvases have zero overlaps/crossings/edge hits and all label boxes inside the canvas; maximize→restore keeps reveal state and relayouts once; 80-step edge-drag resize stays finite and in bounds; aspect use; 2000 erratic frames stay bounded; pause keeps the constellation untouched.
- Security (`security.test.ts`, +5 net): preload API list/channels/literals, validated state forwarding, every IPC handler validates sender + payload, single send to main window, frameless resizable window not kiosk/always-on-top, version 1.5.0 in package + lock.
- Providers (2), stylesheet/chrome inset (2).

## Real-Electron end-to-end (Linux/Xvfb+openbox) — what it proves
Bridge exposes exactly the 6 functions; no Node in the renderer; network blocked; one window, launches maximized (not true full-screen); drag region is only the title strip and buttons are no-drag, canvas/stage/playbar are not draggable (**computed CSS `-webkit-app-region`; an actual mouse drag was NOT performed**); Restore button → window really unmaximizes and label/icon flip to Maximize; Maximize button → maximized again; external `unmaximize` syncs the button; Minimize button → window really minimized; `setSize` → canvas = window − 44 − 96 px, backing store = CSS × DPR; idle at launch (Ready, 0:00, no words, prompt, "Demo … no music connected"); Play, Pause (time, words and progress frozen for 2.5 s), Resume, Space pause/resume, Restart, accessible progress text, completion after real 30 s (Completed, bar full, elapsed = total, stays 4 s, Replay offered), Replay; Close button and Escape both exit with code 0.

## Not verified / limitations
- **Windows**: install, launch, taskbar minimize/restore, snap/DPI/multi-monitor, drag by mouse, double-click maximize, uninstall, reinstall, no autostart — run `scripts\verify-windows.ps1` (extended for 1.5). The 1.4 installer checks also still stand open.
- Installer built via the no-Wine path; rebuild with `npm run dist` on Windows for the canonical artifact. Unsigned (SmartScreen warning).
- Window dragging and double-click maximize rely on Chromium/Windows native behaviour of `-webkit-app-region`; not exercised with a real pointer here.
- When minimized, Chromium throttles animation frames, so the demo clock effectively pauses until restored.
- Rendering "quality" under real GPU/DPI on Windows not assessed; Linux screenshots of idle/playing/restored states were inspected manually.
- Esc still closes the app (kept from 1.4; Space was added without conflicting; a focused button handles Space itself).
- The idle screen shows only the faint star dust and a prompt (no constellation until the first Play).
- Music integration is **not implemented**; only interfaces + demo implementations exist.

## Files changed
New: `electron/windowControls.ts`, `src/components/{TitleBar,PlaybackBar}.tsx`, `src/hooks/useWindowState.ts`, `src/engine/playbackController.ts`, `src/providers/{types,demo}.ts`, `src/__tests__/{windowControls,playback,providers}.test.ts`, `src/engine/__tests__/windowModes.test.ts`, `eslint.config.mjs`, `CHANGELOG.md`, `INSTALL.md`, `docs/SECURITY-AUDIT-1.5.md`, this report.
Modified: `electron/{main,preload,security}.ts`, `src/App.tsx`, `src/types/{global.d.ts,lyrics.ts}`, `src/engine/{lyricsTimelineEngine,layoutMetrics}.ts`, `src/engine/__tests__/{layoutMetrics,positioning}.test.ts`, `src/__tests__/security.test.ts`, `src/components/DevPanel.tsx`, `src/data/demoLyrics.ts`, `src/styles/*.css`, `tsconfig.json`, `package.json`, `package-lock.json`, `README.md`, `scripts/{smoke-electron.cjs,verify-windows.ps1}`.
Removed: `src/components/CloseButton.tsx` (replaced by TitleBar).
