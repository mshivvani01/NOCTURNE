# Test report (1.9.0)
Linux cloud container, Node 22, 2026-11-28. Logs: `docs/test-logs-1.9/`.
| Check | Result |
|---|---|
| typecheck | pass |
| lint | pass |
| `vitest run` | **393 / 393** (21 files; 31 new in `playback19.test.ts`; 1.8 had 362) |
| build | pass |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Electron smoke (Xvfb) | 27/31; the 4 failures are maximize/minimize behaviour needing a window manager (same as 1.8) |
New tests cover: clock progression, pause/resume, correction, dead band, slew (monotonic, forward and backward), seek forward/backward/restart, track change, duration clamp, missing duration/position, invalid reports, stale/lost detection, enhanced/standard/TXT timing modes, repeated/empty lines, sync tolerance, layout stability and determinism, reduced motion, animation-loop cleanup, track-transition clearing, large lyric sets, status wording.
Provider-disabled behaviour and the session/track-transition flows are covered by the 1.8/1.7 suites (still passing).
**Not run / unverified:** Windows, real Spotify, SMTC polling, 60 FPS measurement, memory-leak soak, installer build. A frame-rate or "feels smooth" claim cannot be made from this environment.
