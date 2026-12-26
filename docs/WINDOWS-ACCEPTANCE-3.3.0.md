# Windows 11 + Spotify acceptance, 3.3.0

**Status: NOT PERFORMED. Every scenario is BLOCKED** (authoring environment: Linux sandbox, no Windows, no Wine, no Spotify, no network). No installer was built. This is not a failure; it is an absence of evidence. 3.3.0 must not be presented as a finished, verified release.

| # | Scenario | Result |
|---|---|---|
| 1 | NOCTURNE launches | BLOCKED |
| 2 | Spotify detected | BLOCKED |
| 3 | Metadata correct | BLOCKED |
| 4 | Automatic lookup with an authorised provider | BLOCKED (also needs provider authorization) |
| 5 | Correct online lyrics appear | BLOCKED |
| 6 | Lyrics synchronise | BLOCKED |
| 7 | Track changes | BLOCKED |
| 8 | Old lyrics disappear immediately | BLOCKED on Windows; covered by simulated tests only |
| 9 | Pause/resume | BLOCKED |
| 10 | Seek | BLOCKED |
| 11 | Missing lyrics handled | BLOCKED on Windows; resolver logic covered by simulated tests |
| 12 | Imported lyrics reused | BLOCKED on Windows; simulated chain test only |
| 13 | Spotify continues after NOCTURNE closes | BLOCKED |
| 14 | No helper processes remain | BLOCKED |

Run on Windows 11 with Spotify Desktop: `npm ci`, `npm run build`, `npm run dist`, then the harness under `acceptance/windows` / `scripts/verify-windows.ps1` (see `INSTALL.md`). Note the harness still names reports `*-3.1.1.md`.
