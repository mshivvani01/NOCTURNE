# Performance report 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

**No performance measurements were taken in this release.** In particular, none of the following were measured: startup time, idle/active CPU, memory at launch / 30 min / 60 min, frame rate, worst frame gap, helper lifecycle on Windows, track-change latency. No frame-rate claim (including 60 FPS) is made.

What exists: the dev harnesses `scripts/perf-harness.cjs` and `scripts/bench/*` and the `frameMeter` unit tests (unchanged). Running them under Xvfb without a GPU would not represent a Windows desktop, so they were not run for a report. Library size is capped at 200 entries by design.
