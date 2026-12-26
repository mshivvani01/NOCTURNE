# Process independence review 3.1.1

Question: does NOCTURNE ever terminate or restart Spotify, and does it clean up its own processes? Answer below separates what is **proven by automated tests/inspection on Linux** from what **needs Windows + Spotify** (still BLOCKED).

## 1. NOCTURNE never terminates or restarts Spotify
- **Production code.** `electron/**` contains exactly one `.kill(` call (`WindowsMediaProvider.dispose()`, on its own helper child) and exactly one `spawn` (system PowerShell, `shell:false`, no Spotify path). The helper script never mentions Spotify's executable, writes no files and touches no other process. Existing tests (`helperLifecycle310.test.ts`) assert each of these by scanning source; unchanged and green.
- **Harness.** One `Stop-Process` in `lib/Common.ps1` (`Stop-OwnProcess`), which throws for any process named Spotify and for anything that is not NOCTURNE's main process or a NOCTURNE-marked helper whose parent is NOCTURNE. Two more `Stop-Process -Id` calls act only on the harness's own observer and node runner handles. New 3.1.1 static tests assert: no `taskkill`, no `.Kill(`, no `Stop-Process -Name`, no pipeline into `Stop-Process`, no Spotify/registry/AppData writes; every `Win32_Process` query is filtered.
- Status: **proven by inspection and static tests**; runtime on Windows **BLOCKED**.

## 2. Helper ownership, duplicates, shutdown
Real OS child processes, simulated helper (`fake-helper.cjs`: not PowerShell, not Spotify):
| Property | Test | Result |
|---|---|---|
| One helper after repeated `start()` | `harness311.test.ts` | PASS |
| `stop()` then `start()` -> exactly one new helper, old one dead | `harness311.test.ts` | PASS |
| Crash loops bounded, max one live helper, all dead after `stop()` | `helperProcess310.test.ts` (existing) | PASS |
| Shutdown mid-run kills the child, no retry fires after | `helperProcess310.test.ts` (existing) | PASS |
| Owner **SIGKILLed** (no cleanup code can run) -> helper exits by itself | `harness311.test.ts` (new, real processes) | PASS (POSIX only; skipped on Windows) |
Windows equivalents with the real PowerShell helper (`windowsOnly310.test.ts`, scenarios PA-PF, H12, H13): **BLOCKED**.

## 3. PID changes are not proof of a restart
Before 3.1.1 a changed Spotify PID/start time failed the scenario by itself. That is both unsafe to trust (Store builds, updaters and crash-relaunch change PIDs) and weak (a restart can be hidden if only the main PID is compared once). Now:
- The harness records Spotify main PID + start time before/after, **every** snapshot taken during the scenario (Spotify, NOCTURNE, helper PIDs and counts), and the independent SMTC observer's samples.
- A restart is **asserted** only when corroborated: the Spotify main process is absent from some snapshot taken during the scenario, **or** the observer saw the Spotify session disappear. Identity change without corroboration is recorded (`spotifyIdentityChanged=true`, `restartCorroborated=false`) and passes the automatic check; the operator's "is Spotify still audibly playing/paused?" verdict decides.
- The playback-continuity check (always playing, position advancing, no seek jumps / stayed paused) remains an independent automatic check.
Caveat: absence between snapshots shorter than the sampling interval cannot be seen; this is why the operator verdict and the playback-continuity check remain.

## 4. Restarting NOCTURNE does not require restarting Spotify
Scenarios PC (start NOCTURNE while Spotify already plays) and PF (repeated open/close cycles): **BLOCKED** until run on Windows. Provider-level tests show a fresh provider instance starts cleanly and independently (`H13` in `helperProcess310.test.ts`).

## Verdict
No code path in NOCTURNE or its harness can terminate Spotify (inspection + tests). Real-Windows confirmation: **not performed**.
