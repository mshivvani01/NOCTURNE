# Test report (1.8.0)
Run in a Linux cloud container, Node 22, 2026-11-28. Logs: `docs/test-logs-1.8/`.

## Executed
| Check | Result |
|---|---|
| `npm ci` | succeeded |
| `npm run typecheck` | pass |
| `npm run lint` | pass (after fixing one lint error in new code) |
| `npx vitest run` | **362 / 362 pass** (20 files; 29 new in `providers18.test.ts`; baseline 1.7 was 333) |
| `npm run build` | pass (renderer + electron) |
| `npm audit --omit=dev` | 0 vulnerabilities |
| Electron smoke (`scripts/smoke-electron.cjs`, Xvfb) | 27 of 31 checks pass; 4 fail: maximize/minimize behaviour (no window manager under Xvfb). Treated as environment limits, not verified on Windows. |

## New test coverage
Provider registration, disabled/dormant behaviour, missing credentials, invalid configuration, valid and invalid provider responses (mocked), timeout, cancellation, rate limiting and cool-down, size cap, de-duplication, wrong-version rejection, timing labels (line-estimated / word-exact / unsynchronized), status sanitising.

## Not run
Windows install/run, Windows SMTC with real Spotify, live LRCLIB/Musixmatch calls, installer build (`dist`), `verify:fuses`, packaged smoke. **No Windows installer is included.**
Existing 1.7 tests continue to cover matching, LRC/TXT parsing, local library reuse, cache restrictions, IPC validation and playback state transitions.
