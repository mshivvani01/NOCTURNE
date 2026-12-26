# Known issues (2.0.0)
- Real toolchain, Windows, Spotify, installer: unverified (see TEST-REPORT-2.0).
- New React screens and IPC handlers have never been type-checked or run.
- No frame-rate/particle measurement; Diagnostics shows "unavailable". No 60 FPS claim.
- Duplicates are counted but not resolvable in the UI; metadata cannot be edited in place.
- SMTC still polls once per second. Online providers dormant (no authorisation); nothing is fetched.
- Unsigned installer. All 1.9.1 items in `KNOWN-ISSUES-1.9.1.md` that are not listed as fixed above still apply (item 4 "no diagnostics UI" and item 5 "no library export" are addressed in part).
