# Change summary 3.0.0 -> 3.1.0

## Product code (small, behaviour-preserving except one fix)
| File | Change |
|---|---|
| `electron/media/windowsMediaProvider.ts` | **Fix NOC-310-01**: watchdog re-armed only by a valid helper line (previously any bytes). New optional `onLifecycle` observer + `HelperLifecycleEvent` type. No change to retry/backoff policy. |
| `electron/media/smtcScript.ts` | Marker comment `NOCTURNE-SMTC-HELPER` + exported `SMTC_HELPER_MARKER`. Script remains read-only; still never names Spotify. |
| `electron/media/acceptanceLog.ts` (new) | Opt-in JSONL evidence log (`NOCTURNE_ACCEPTANCE_LOG`), absolute `.jsonl` path only, 20 MB cap, failures swallowed. OFF by default. |
| `electron/main.ts` | Creates the logger from `process.env`, passes lifecycle events and states to it, logs app start/quit. |

Not changed: UI, IPC surface/security restrictions, retry policy, Spotify-only filtering, playback clock, Electron fuses, packaging.

## Tests
New: `helperLifecycle310` (30), `helperProcess310` (10, real OS processes, simulated helper), `windowsOnly310` (2, Windows only, skipped elsewhere), `acceptance310` (26), `release310` (4). Modified: `release300.test.ts` (literal 3.0.0 pin replaced by package/lock/README consistency; exact pin now in `release310`). No other test touched or weakened. The NOC-310-01 regression tests were mutation-checked: they fail on the old behaviour. (A first version of that test did NOT fail on the mutant; it was strengthened before being accepted.)

## Harness
`acceptance/windows/*`, `scripts/acceptance/*`, `docs/*-3.1.0.md` (generated), `docs/test-logs-3.1.0/*` (recorded gate output).

## Findings during this work
1. NOC-310-01 (fixed) - see above.
2. Documented, unchanged: a backward seek to the first 3 s while playing is treated as a restart.
3. Open question for the Windows run: the first-output watchdog is 10 s from spawn. On a cold, slow machine PowerShell + `Add-Type` start-up might approach that and trigger a needless restart. H01 records `time-to-first-output`; if it is near 10 s, raise the first-output grace. Not changed without evidence.
4. Force-terminating NOCTURNE leaves its helper alive for up to ~1 s (parent poll) plus any in-flight WinRT wait (up to 5 s). PB measures it against a 15 s budget.
5. Smoke suite: 27/31 in this sandbox, identical to the untouched 3.0.0 baseline (no window manager). Not a pass; re-run on Windows.
