# Baseline audit — 2.0.3 -> 2.0.4
Environment: Linux 6.18 container, Node v22.23.5, Electron 45.5.0, Xvfb 1920x1080x24 + Openbox 3.6.1 + xdotool 3.20160805.1. Not Windows.

Commands run on the unmodified 2.0.3 tree (before any 2.0.4 change): `npm ci`, `npm run typecheck`, `npm run lint`, `npx vitest run` (570 passed), `npm run build`, `npm audit --omit=dev` and `npm audit` (0 vulnerabilities each), `node scripts/smoke-electron.cjs` under Xvfb **without** a window manager (27/31). Logs: `docs/test-logs-2.0.3/`.

## Existing defects (code)
1. No focus management in the four modal dialogs: no initial focus, no Tab containment, no focus restoration (found 2.0.4, fixed).
2. The 2.0.3 Escape fix had only fake-timer unit tests; no real-window evidence (addressed in 2.0.4).
3. Rotated corrupt library copies have no in-app recovery UI (not fixed; see LIBRARY-ACCEPTANCE-2.0.4.md).

## Environment limitations (not code defects)
- The 4 smoke failures in 2.0.3 (launches maximized, Restore label, Maximize click, Minimize click) require a window manager. With Openbox the same script passes 31/31 with no code change.
- No Windows, no Spotify, no Wine: SMTC, installer, fuses on the packaged exe, shortcuts, uninstall are BLOCKED.
- Playwright keyboard events use CDP and do **not** reach Electron's main-process `before-input-event`; real key events need xdotool.

## Not audited line-by-line in this session
SMTC PowerShell helper, lyrics resolver, constellation engine and playback clock were read only through their existing tests (all passing); no new review of their logic was performed.
