# Windows SMTC + Spotify acceptance — **BLOCKED**
This session ran on Linux with no Windows, PowerShell/WinRT, or Spotify desktop. **No item below was tested; none is claimed.** No fake process or simulated session was used as a substitute.

| Item | Status |
|---|---|
| Spotify detected; title/artist/album | BLOCKED |
| Playing / paused state | BLOCKED |
| Position and duration; position updates | BLOCKED |
| Track change; Spotify close; Spotify restart | BLOCKED |
| No stale metadata after session loss | BLOCKED (mocked unit tests exist: `media.test.ts`, `windows191.test.ts`; they are not Windows evidence) |
| Other media apps not treated as Spotify | BLOCKED (filter unit-tested only) |
| Closing NOCTURNE leaves Spotify playing | BLOCKED |
| NOCTURNE never controls playback | Code never sends transport commands (read-only helper; unchanged since 1.9.1); not verified at runtime |

Manual procedure: see `WINDOWS-MANUAL-VERIFICATION-2.0.4.md`.
