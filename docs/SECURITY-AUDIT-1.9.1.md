# Security audit (1.9.1) — delta over 1.9.0

Scope: only what changed. The 1.9.0 audit (`SECURITY-AUDIT-1.9.md`) remains the baseline; its Electron settings were **not re-verified** in a running app for 1.9.1. `npm audit` was **not run** (no registry access).

| Area | Change | Assessment |
|---|---|---|
| Helper script | Still a fixed, read-only PowerShell constant; only interpolated values are the validated integer parent pid and the constant `MAX_SESSIONS` | No new input reaches the shell. Static tests forbid playback control, network, audio and process-kill APIs |
| Helper output | Now carries up to 8 sessions per line (line limit 8 KB -> 16 KB) | Every string is passed through `cleanText` (control/bidi characters stripped, 300-char cap), numbers range-checked, unknown fields dropped, array capped |
| Session selection | Non-Spotify sessions are dropped in the main process | Reduces what NOCTURNE displays or sends to the renderer; unrelated app titles never cross IPC |
| Processes | Provider kills only the child it spawned; listeners detached; watchdog bounded | No `taskkill`/`Stop-Process`/`process.kill`; asserted by test. Spotify is never signalled |
| Uninstall | `deleteAppDataOnUninstall: false` | Avoids silent deletion of user data; leaves data behind after uninstall (documented) |
| Network / IPC / preload / CSP | unchanged | no new channels, no new permissions |
| Code signing | none | unsigned; stated plainly in the installer document |
| Residual / unverified | WinRT/PowerShell behaviour on real systems; Windows execution-policy or Constrained Language Mode machines (script would fail; the provider then reports `unavailable`); AV heuristics on `-EncodedCommand` (unsigned, encoded PowerShell can be flagged by some security products) |
