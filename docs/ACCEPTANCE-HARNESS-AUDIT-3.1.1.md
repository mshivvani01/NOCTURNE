# Acceptance harness audit 3.1.1

Reviewed: `acceptance/windows/*` (Run-Acceptance.ps1, Watch-Smtc.ps1, Test-Prerequisites.ps1, lib/Common.ps1, scenarios.json), `scripts/acceptance/*`, `scripts/smoke-electron.cjs`. Baseline (before any change): vitest 710 passed / 6 skipped, both tsc clean, eslint clean, build OK, `npm audit` 1 critical (`docs/test-logs-3.1.1/baseline-3.1.0/`).

**Important limit:** no Windows and no PowerShell 5.1 were available. The scripts were parse-checked with PowerShell 7.4 on Linux and covered by static tests. None of the audit items below were *executed* on Windows. Items are marked **Verified by test** (automated), **Verified by reading**, or **Needs Windows**.

## Findings and actions
| Area | Finding | Action | Status |
|---|---|---|---|
| Interrupted runs | No run-level status: a Ctrl+C'd run produced a `results.json` indistinguishable from a complete one, and unexecuted scenarios were simply absent. | `runId`, `startedAt`, `endedAt`, `runStatus` (`in-progress` written before the first scenario; `complete`/`interrupted` only from the `finally` block). Selected-but-unexecuted scenarios are recorded BLOCKED ("NOT EXECUTED"). Classifier (`report-lib.cjs::classify`) refuses to accept any run that is not `complete` and unfiltered. | Verified by test (static + synthetic + mutation-checked); **Needs Windows** for the PowerShell path |
| Unique test IDs | Scenario ids repeat across runs. | Each row has `executionId = <runId>:<id>`. | Verified by test (static) |
| Evidence fields | Start, end, environment (top-level), expected, actual, PASS/FAIL/BLOCKED, diagnostics already present; end timestamp was epoch-only. | Added ISO `endedAt`. | Verified by reading |
| Synthetic evidence | `Complete-Run` maps no-checks + no operator verdict to BLOCKED; unknown strings are BLOCKED (existing test). No path auto-marks an unexecuted scenario PASS. | None needed. | Verified by test |
| Spotify identity | A PID / start-time change failed the scenario outright. | Now inconclusive unless corroborated (see PROCESS-INDEPENDENCE-REVIEW-3.1.1.md). | Verified by test (static); **Needs Windows** |
| PowerShell 5.1 / 7 compatibility | Files are ASCII-only (5.1 reads BOM-less files as ANSI) and use no `??`, `?.`, `&&`/`\|\|` chains, `-Parallel`, `-AsHashtable`. All parse under PS 7.4. | Added tests that keep it that way. | Verified by test for syntax; 5.1 *runtime* behaviour **Needs Windows** |
| Executable path / quoting | `-AppPath` is resolved with `Resolve-Path`; `-File` and `-OutFile` arguments are wrapped in quotes for `Start-Process` (paths with spaces). | None. | Verified by reading; **Needs Windows** (path with spaces not exercised) |
| Safe process inspection | Every `Get-CimInstance Win32_Process` is name/id filtered (test added). Spotify is only listed. | None. | Verified by test (static) |
| Termination safety | Exactly one `Stop-Process` in `lib/Common.ps1` (`Stop-OwnProcess`: refuses Spotify, non-NOCTURNE, non-marked helpers); plus the harness's own observer and node runner. No `taskkill`, `.Kill(`, registry or Spotify-path writes (test added). | None. | Verified by test (static) |
| Timeouts | Process waits are bounded (30 s launch, 15 s close, 20-30 s helper-gone, 360 s provider-fault runner with forced stop of *its own* node process). Operator prompts (`Read-Host`) are intentionally unbounded; the operator can answer `b` (BLOCKED). | None. | Verified by reading |
| Exit codes | The harness prints results and exits normally; the verdict comes from `acceptance:report`. A failed check is recorded as FAIL, not an exit code. | Documented. Smoke script now exits 0/1/3. | Verified by reading |
| Cleanup | `finally` closes NOCTURNE, stops the observer, reports leftover helpers. Observer and helper exit by themselves when their parent dies (observer `-ParentPid`, helper parent watch; real-process orphan test added with a simulated helper). | None beyond the above. | Verified by test (simulated helper); **Needs Windows** (real helper) |
| Smoke harness | See `ELECTRON-SMOKE-INVESTIGATION-3.1.1.md`. | WM detection; BLOCKED + exit 3. | Verified by run |
| Report generator | Wrote `*-3.1.0.md`, which would overwrite historical reports. | Now writes `*-3.1.1.md`; adds the four-class evidence summary (A automated / B Windows OS integration / C real Spotify / D BLOCKED) with Class A read from the recorded gate log. | Verified by test |
| Dependency advisory | `cross-spawn` 7.0.6 critical (Windows batch-file command injection, dev tree only). | Lockfile bump to 7.1.2; `npm audit` now 0. | Verified by run |

## Not changed (deliberately)
UI, features, providers, architecture, helper script, scenario catalogue (39 scenarios), the existing acceptance logic outside the items above.

## Known gaps
- No execution on Windows PowerShell 5.1; first real run may reveal harness bugs. Send back the evidence folder even if it ends `interrupted`.
- The `acceptance:run` flow is interactive by design (operator operates Spotify and gives a verdict).
- The "interrupted" path (Ctrl+C) in `finally` is verified only by static tests and PS 7 parsing.
