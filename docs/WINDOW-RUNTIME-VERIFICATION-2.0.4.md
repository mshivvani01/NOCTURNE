# Window runtime verification (Linux only)
Environment: Linux 6.18 container, Node v22.23.5, Electron 45.5.0, Xvfb 1920x1080x24 + Openbox 3.6.1 + xdotool 3.20160805.1. Not Windows.

## Investigation
The implementation and the test environment were checked separately. Run **without** a window manager: 27/31, failing exactly the four checks that need WM-driven maximize/minimize. Run **with Openbox**: **31/31** (`docs/test-logs-2.0.4/final-smoke-electron.log`). No source change and no test-expectation change was made for these checks; the dependency is documented in the script header and below.

## Covered at runtime on Linux (31 checks)
bridge whitelist; no Node globals in renderer; network blocked; launches maximized; label/icon states Restore/Maximize match native state; Restore and Maximize through the UI; external unmaximize synced to the UI; minimize; canvas size = window size x DPR; drag regions; playback controls; close button and Escape exit code 0.
Escape/hung-renderer/reopen: see ESCAPE-RUNTIME-VERIFICATION-2.0.4.md.

## Dependency
`xvfb-run -a -s "-screen 0 1920x1080x24" bash -c 'openbox & sleep 1; NODE_PATH=<playwright dir> node scripts/smoke-electron.cjs'` (`npm run smoke:electron` inside that wrapper).

## Not verified
Windows native snap/maximize/minimize behaviour, taskbar interaction, multi-monitor/high-DPI scaling, focus on reopen on Windows, process cleanup on Windows. Minimum window dimensions were not audited.
