# Electron window verification 2.3.0

Environment: Linux, Xvfb 1920x1080, Openbox window manager, Electron from `npm ci`, Playwright `_electron`. **This is not a Windows test.**

## The 2.2.0 "4 failures"
Investigated separately: implementation vs environment. 2.2.0 ran under Xvfb with **no window manager**, where `minimize()` / `maximize()` have nothing to act on. Under Openbox the **unchanged** `scripts/smoke-electron.cjs` and unchanged app code pass **31/31**. Test expectations were not edited. Conclusion: environment gap, not an app defect (the same cause was recorded in the 2.0.4 notes).

## Results (exit code 0 for each)
| Suite | Result | Covers |
|---|---|---|
| smoke:electron | 31/31 | launch maximized, Restore, Maximize, Minimize, external unmaximize sync, resize/canvas recalculation, demo play/pause/resume/replay, Space, Close and Escape exit code 0 |
| smoke:escape | 20/20 | Escape layering per panel, app close |
| smoke:a11y | 10/10 | dialog focus entry, Tab/Shift+Tab containment, accessible names, focus restoration |

## Not verified
Native window controls and title-bar behaviour on Windows, the installed application, reopen after close, process cleanup beyond exit code 0, multi-monitor DPI.
