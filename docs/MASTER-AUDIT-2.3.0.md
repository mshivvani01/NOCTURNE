# Master audit 2.3.0 (targeted; NOT a line-by-line audit of every module)

Method: re-ran the full toolchain on the 2.2.0 tree, then drove the real Electron app (Xvfb + Openbox) and read the code behind every failure. Static review covered the library/recovery path and the dialog focus hook. The Electron main/preload/IPC, SMTC helper, lyrics parsers, constellation engine and remaining components were covered only by the existing 613+ tests, lint, typecheck and the four smoke suites; they were **not** read line by line.

## Defect register
| ID | Severity | Files | Root cause | Fix | Regression test | Verification |
|---|---|---|---|---|---|---|
| NOC-230-01 | High (keyboard/a11y; focus escapes a modal) | src/hooks/useDialogFocus.ts | While recovery is open, the Library's controls stay mounted inside `<div hidden>`; `focusableIn` checked only each element's own `hidden`, so hidden "Close" counted as the last control and the Tab trap never wrapped. Tab from Cancel reached title-bar Minimize. Found by the new rendered test (it failed 20/21 before the fix). | `focusableIn` ignores elements with a hidden / aria-hidden ancestor below the dialog root | release230.test.ts (2 tests, fake-element stand-in) + smoke-recovery "Tab/Shift+Tab x25 stays inside" | Real Electron: pass |
| NOC-230-02 | Medium (a11y; focus lost to `<body>`) | LibraryRecovery.tsx, LibraryPanel.tsx | The clicked control unmounted on every recovery step change; nothing moved focus | Step containers are focusable and focused on step change; closing recovery refocuses "Recover lyrics…" | release230.test.ts (source-level) + smoke-recovery "focus moved into the preview step", "focus returns to Recover lyrics…" | Real Electron: pass |
| NOC-230-03 | Info (not an app defect) | smoke environment | The 4 failing 2.2.0 window checks need a window manager; none was installed | Installed Openbox; tests and code unchanged | n/a | smoke:electron 31/31 |

## Observations, not changed
- `MAX_ENTRIES` is 200, so the brief's 1,000 / 5,000-entry library sizes cannot exist in the app by design; they were not measured.
- No TODO/FIXME comments exist in `src` or `electron` (grep).

## Not audited / not verified
SMTC PowerShell/WinRT behaviour (Windows only), line-by-line review of Electron main/preload/IPC, constellation engine, lyrics parsers, unused-dependency analysis, memory/listener-leak analysis.
