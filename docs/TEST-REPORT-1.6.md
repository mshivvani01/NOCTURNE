> **Historical 1.6.0 report, kept as received. Superseded by `docs/TEST-REPORT-1.6.1.md`.** The 1.6.0 installer and fuse results below were not re-run for 1.6.1.

# Test report — 1.6.0 (environment: Linux, Node 22, npm 10; nothing run on Windows)
| Command | Result |
|---|---|
| `npm ci` | OK (472 packages) |
| `npm run typecheck` | OK (renderer + electron) |
| `npm run lint` | OK, 0 problems |
| `npm test` | **221 passed / 221** in 16 files (133 pre-existing + 88 new; 1 pre-existing layout test is occasionally flaky, see KNOWN-LIMITATIONS #11) |
| `npm run build` | OK |
| `npm run dist:linux-nowine` | OK -> `release/NOCTURNE-Setup-1.6.0.exe` (121.8 MB, unsigned), SHA-256 `9f39d21a3e3f377c34d566294e0ccbb071a56a94acaecdbb3f983550b2649718` |
| `npm run verify:fuses` | PASS (all expected fuse states) |
| `npm audit --omit=dev` | 0 vulnerabilities |
Not run: the installer, real Electron end-to-end smoke for 1.6, any Windows-specific test, Spotify. **Windows media integration: UNVERIFIED.**
New coverage: media sanitising/helper protocol/provider lifecycle with a fake process (unavailable, crash+backoff, dedupe); tracker (availability, status, track change,
duplicates, rapid changes, session loss, repeat); LRC/plain-text/Unicode/malformed/file validation; word segmentation, interpolation, duplicates, scenes; engine seek/sync/pause/resume/clear;
matching; MusicSession (stale responses, provider failure, choose, unsynchronized, import, demo fallback); Now Playing text; constellation emphasis/resize/empty; security grep tests.
Renderer tests are logic/view-model tests (the project's Vitest environment is `node`; no DOM/React rendering tests were added).
