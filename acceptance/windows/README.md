# NOCTURNE 3.1.1 - Windows + Spotify acceptance harness

**Status of this package: acceptance has NOT been performed.** It was prepared on Linux with no Windows and no Spotify.
Every real-Windows test is **BLOCKED** and the release is **NOT ACCEPTED** until you run this harness on Windows and the
evidence says otherwise. Nothing in this package is fabricated evidence, and a mock is never presented as Spotify acceptance.

## The three test layers (keep them separate)
| Layer | Where | What it proves | Counts as Windows/Spotify acceptance? |
|---|---|---|---|
| 1. Automated unit tests | `npm test` (any OS) | Provider logic with a fake helper and fake timers; parsing; tracker; classifier | **No** |
| 2. Process-level tests | `npm test` (any OS) | Real provider + **real OS child processes** (simulated helper `scripts/acceptance/fake-helper.cjs`): crash loops, garbage, hangs, ENOENT, shutdown, PID liveness | **No** (not PowerShell, not SMTC, not Spotify) |
| 2b. Windows integration | `npm run test:windows` (Windows only; skipped elsewhere) | Real PowerShell/WinRT helper starts, speaks the protocol, one instance, cleaned up, exits when its parent is force-killed. **No Spotify needed** | Partly: proves the helper on Windows, not Spotify behaviour |
| 3. Spotify acceptance | `acceptance/windows/Run-Acceptance.ps1` | Everything in the brief against real Spotify Desktop | **Yes, and only this** |

## Safety (read before running)
- The harness **never controls Spotify**: it does not play, pause, skip, close, restart, log in or touch any Spotify file/setting. It only *lists* Spotify processes (read-only) and reads the Windows media session with an independent read-only observer (`Watch-Smtc.ps1`). **You** operate Spotify when asked.
- The only processes it may terminate are **NOCTURNE's own main process** and **NOCTURNE's own helper `powershell.exe`** (recognised by an embedded marker *and* a live NOCTURNE parent), through one guarded function (`Stop-OwnProcess`) that refuses everything else and refuses anything named Spotify unconditionally. Tests verify this.
- It changes nothing outside `acceptance-evidence\`. No registry, no installs, no system settings. `-ExecutionPolicy Bypass` in the commands applies to that single process only.
- NOCTURNE itself is told to log via the environment variable `NOCTURNE_ACCEPTANCE_LOG` (set only for the NOCTURNE process the harness starts, then restored). **That log contains track titles/artists**, so review `acceptance-evidence\` before sharing it.
- Reversible: delete `acceptance-evidence\` to remove everything the harness produced.

## Requirements
Windows 10 1809+ or 11, Windows PowerShell 5.1 (built in), Node.js >= 22.12 + npm, Spotify Desktop (installer or Store build) signed in with something to play (ideally a playlist of 3+ tracks longer than 2 minutes), a second media source (a browser video or VLC) for scenario S14.

## Procedure
```powershell
# 1. From the project root
npm ci
npm run typecheck; npm run lint; npm test; npm run build
npm run test:windows                 # layer 2b: real helper, no Spotify needed
npm run pack                         # -> release\win-unpacked\NOCTURNE.exe   (unsigned, local only)
npm run acceptance:preflight         # read-only checks; fix any FAIL first

# 2. Real acceptance (interactive, roughly 45-60 minutes)
npm run acceptance:run -- -AppPath .\release\win-unpacked\NOCTURNE.exe
#   useful switches: -Only S01,S02 | -Only helper | -Only process | -ManualClose | -ReopenCycles 5 | -SkipProviderFaults

# 3. Derive latency + derived scenarios, then regenerate the six reports from the real evidence
npm run acceptance:finalize -- .\acceptance-evidence\<timestamp>
npm run acceptance:report   -- .\acceptance-evidence\<timestamp>
npm run acceptance:gates                                  # records typecheck/lint/test/build/audit/smoke for THIS machine
```
Then send back the whole `acceptance-evidence\<timestamp>\` folder (after checking it for anything private) together with the regenerated `docs\*-3.1.0.md`.

### What you do vs. what the harness does
- **S01-S15** (SMTC states): you operate Spotify as instructed, press Enter, and give a verdict. The harness cross-checks NOCTURNE against the independent observer (title, artist, status, position within 3.5 s, process hygiene). **PASS needs your verdict AND every automatic check; a failed check is FAIL, with no override.** `b` = could not perform = **BLOCKED**.
- **H02, H04, H05, H06, H11**: fully automatic. The real provider runs with real `powershell.exe`; selected launches are swapped for faulty PowerShell (silent / `exit 3` / garbage / missing exe / throw) while every other launch is the genuine helper. The harness samples process counts every 500 ms.
- **H01, H03, H09, H10, H12, H13**: the real Electron app; the harness terminates only NOCTURNE's own helper (H03: once; H10: six times in a row, ~3 minutes because the 6th retry is the 60 s slow cadence).
- **PA-PF** (independence): Spotify must be playing/paused as stated (the observer must *see* it). The harness snapshots Spotify processes (PID + start time of the main process), closes/force-terminates/restarts only NOCTURNE, and checks playback continuity with the observer. You confirm by ear.
- **D01-D05, H08**: derived by `acceptance:finalize` from the logs. If a condition never occurred (for example no empty-metadata track, or no other app ever playing) the scenario stays **BLOCKED**; it is never inferred.
- **H07**: a genuine WinRT media-manager failure cannot be induced safely. It stays BLOCKED unless you really observed one.

## Definitions
- **Detection latency** = NOCTURNE main-process publish time minus the first sighting of the same change by the independent observer (same machine clock). Resolution about +/-250 ms; Windows/Spotify's own SMTC update delay is invisible to both. Budget (3 s) and orphan-exit budget (15 s) are harness thresholds in `scenarios.json`, not Windows/Spotify specifications.
- **Spotify PID change** is not automatically a NOCTURNE-caused restart. The harness gates on the Spotify *main* process (PID + start time), records all other Spotify processes as information (renderer/GPU children can legitimately respawn) and corroborates with observed playback.
- **Seek backward to the very start** while playing (from more than 8 s in, landing within 3 s) is treated by design as a restart/new track-change for the lyric timeline. S09 therefore asks you to seek to the middle.

## Troubleshooting
- *Observer failed to start*: it needs Windows PowerShell 5.1 (not PowerShell 7). Run the harness from any shell; it launches `powershell.exe` itself.
- *Close scenarios FAIL on "closed normally"*: the harness asks Windows to close the main window. If your build ignores that, rerun with `-ManualClose` and press Escape yourself when asked.
- *Dev mode*: `-AppPath .\node_modules\electron\dist\electron.exe -AppArgs .` (process name becomes `electron`; the app must be built first).
- *Stray helper processes before starting*: close NOCTURNE, wait 20 s; they exit by themselves when their parent is gone.

## Files
`Run-Acceptance.ps1` orchestrator - `Watch-Smtc.ps1` independent observer - `Test-Prerequisites.ps1` preflight - `lib\Common.ps1` shared functions - `scenarios.json` the catalogue that drives both the harness and the reports - `..\..\scripts\acceptance\` Node tools (fault runner, latency correlation, derivation, classifier, report generator, gates recorder, simulated helper).

## 3.1.1 additions (read before running)

* **Run integrity.** `results.json` now carries `runId`, `startedAt`, `endedAt`, and `runStatus`: `in-progress` (written before the first scenario), then `complete` or `interrupted` (set only by the harness's `finally` block). A run stopped with Ctrl+C or a closed window stays distinguishable: it is `interrupted`, every selected scenario that never ran is recorded **BLOCKED ("NOT EXECUTED")**, and the classifier will **never** report ACCEPTED for anything but a `complete` run with no `-Only` filter. Re-run the whole harness to accept.
* **Each scenario row** has a unique `executionId` (`<runId>:<scenarioId>`), `startedAt`, `endedAt`, `expected`, `actual`, `checks[]`, result PASS / FAIL / BLOCKED, and the observations (Spotify main PID + start time, NOCTURNE PID, helper PID, process counts before/after) in `observation` and `process-snapshots.jsonl`.
* **A Spotify PID change alone is not proof of a restart** (Store builds, updaters and crash-relaunch can change it). The check now fails only when a PID/start-time change is **corroborated** (Spotify main process absent in a snapshot, or the independent observer saw the session vanish). If the identity changed without corroboration, the check passes with the facts recorded and the operator's audible verdict (asked at the end) is the tie-breaker.
* **PowerShell versions.** Scripts are ASCII-only and avoid PowerShell-7-only syntax so that **Windows PowerShell 5.1** (the one that ships with Windows 10/11) runs them; the SMTC observer and helper REQUIRE 5.1 (WinRT). `pwsh` 7 is only used by the unit tests for syntax checks.
* **What was and was NOT run to produce 3.1.1.** The `.ps1` files were parse-checked with PowerShell 7 on Linux and unit-tested statically. They have **never been executed on Windows by the authors of 3.1.1**. Treat your first run as the first real run; send back the evidence folder even if it ends `interrupted`.
* Run: `powershell -NoProfile -ExecutionPolicy Bypass -File acceptance\windows\Test-Prerequisites.ps1`, then `Run-Acceptance.ps1 -AppPath .\release\win-unpacked\NOCTURNE.exe`, then `npm run acceptance:finalize -- <evidence dir>` and `npm run acceptance:report -- <evidence dir>`. Add `-ManualClose` if the automatic window-close request does not close NOCTURNE.
