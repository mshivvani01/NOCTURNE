# Accessibility report 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

## Executed
- `smoke:a11y` (rendered in real Electron): 10/10 checks.
- `smoke:recovery`: Tab/Shift+Tab x25 stays inside the recovery dialog; focus moves into each step and returns to "Recover lyrics..." on close.
- `smoke:escape`: Escape layering across panels.
- Unit tests for the dialog focus hook (hidden-ancestor handling from 2.3.0).

## Not performed (explicit)
- **No screen-reader testing** (NVDA/Narrator/JAWS) of any kind. Automated DOM checks are not a substitute and no claim of screen-reader support is made.
- No contrast-ratio measurement of the final palette, no 125-200 % DPI review, no review of reduced-motion visuals, no live-region announcement check beyond what the existing tests assert.
