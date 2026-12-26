# Electron smoke investigation 3.1.1

Scope: the four failing checks of `npm run smoke:electron` recorded in the 3.1.0 report (27/31). Executed 2026-12-01, Linux (Xvfb), Electron 45, real Electron via Playwright. Logs: `docs/test-logs-3.1.1/smoke-electron-*.log`.

## Method
1. Ran the **unmodified 3.1.0** script under Xvfb **with** a window manager (openbox): **31/31 pass** (`smoke-electron-3.1.0-code-with-openbox.log`).
2. Ran the **unmodified 3.1.0** script under Xvfb **without** a window manager: **27/31, exactly the four reported failures** (`smoke-electron-3.1.0-code-no-window-manager-BEFORE-fix.log`). The 3.1.0 failure is therefore reproduced and isolated to one variable.
3. Compared with the 3.0.0 baseline log shipped in `docs/test-logs-3.1.0/baseline-3.0.0-smoke-electron.log`: the identical four checks fail in the identical environment.

## The four failures, individually
| # | Test (script line text) | Failing assertion | Why it fails without a WM | Classification |
|---|---|---|---|---|
| 1 | `launches maximized` | `BrowserWindow.isMaximized() === true` right after launch | Maximizing is a request to the window manager (`_NET_WM_STATE_MAXIMIZED`). With no WM nobody honours it, so the state never becomes true. | Environment limitation + harness defect (the harness did not detect the missing precondition) |
| 2 | `max button says Restore while maximized` | button `aria-label === 'Restore'` | The label is derived from the window state in #1 (`onWindowState`); state stays "normal" so the label is `Maximize`. Consequence of #1, not an independent bug. | same |
| 3 | `Maximize click -> maximized again` | `isMaximized() === true` after clicking Maximize | Same WM dependency: `win.maximize()` is called (the IPC path is covered by the passing "Restore click" and "external unmaximize syncs the button" checks) but no WM applies it. | same |
| 4 | `Minimize click -> window minimized` | `isMinimized() === true` | Minimize (iconify) is likewise a WM operation. | same |

**No application defect was found.** Evidence: with a WM the same code passes all four; the IPC handlers, the title-bar buttons and the state sync are also exercised by the checks that pass without a WM.

## What was changed (harness only, assertions untouched)
`scripts/smoke-electron.cjs` now checks for a running window manager (`xprop -root _NET_SUPPORTING_WM_CHECK` on Linux; always true on Windows/macOS; if it cannot be proved the WM is treated as absent). Without one, the four WM-dependent checks are printed as `BLOCKED` with the reason, counted separately (`27/31 checks passed, 0 failed, 4 BLOCKED`), and the process exits **3** (not 0). They are never reported as PASS and never silently skipped; the release-gate runner records exit 3 as BLOCKED. Setting `NOCTURNE_SMOKE_ASSUME_WM=1` forces evaluation.

## Results after the change
| Environment | Result | Exit | Log |
|---|---|---|---|
| Xvfb + openbox | 31/31 passed, 0 failed, 0 BLOCKED | 0 | `smoke-electron.log` (release gate) |
| Xvfb, no WM | 27/31 passed, 0 failed, **4 BLOCKED** | 3 | `smoke-electron-no-window-manager.log` |

## Windows verification requirement (still open)
Maximize / Restore / Minimize and "launches maximized" must be verified on **real Windows 10/11** (`npm run smoke:electron` on Windows needs Playwright installed: `npm i --no-save playwright`; it will run all 31 checks since a window manager always exists). A Linux 31/31 with openbox is evidence for the app logic only; it is **not** Windows evidence. Status: **BLOCKED (not performed)**.
