# Windows acceptance report (3.2.0)

**Result: NOT PERFORMED. Every item below is PENDING.** The authoring environment was Linux with no Windows, no Spotify Desktop and no packaged Windows build. Linux unit/integration tests and the Linux Electron smoke are **not** Windows acceptance (see `TEST-REPORT-3.2.0.md` for what did run).

| # | Scenario (Windows 11, packaged app, Spotify Desktop) | Status |
|---|---|---|
| 1 | NOCTURNE launches | PENDING |
| 2 | Spotify metadata (title, artist, album, duration) detected | PENDING |
| 3 | Lyrics retrieval starts automatically **when an authorized provider is configured** | PENDING - and blocked on the external requirement: no authorized provider exists |
| 3b | Without a provider: the "No online lyrics provider is set up" state shows, imported lyrics for the song are used automatically | PENDING |
| 4 | Correct lyrics displayed | PENDING |
| 5 | Playback synchronisation | PENDING |
| 6 | Track change triggers a fresh lookup; old lyrics vanish immediately | PENDING |
| 7 | Pause / resume | PENDING |
| 8 | Seeking forward and backward | PENDING |
| 9 | Missing lyrics handled | PENDING |
| 10 | Closing NOCTURNE does not close Spotify | PENDING |
| 11 | No orphaned helper processes | PENDING |

How to run it: `npm ci`, `npm run build`, `npm run pack`, then `acceptance/windows/README.md` (`npm run acceptance:preflight`, `npm run acceptance:run`). For scenarios 3-6 first configure a provider you are authorized to use (`PROVIDER-AUTHORIZATION-3.2.0.md`) - or import an `.lrc` file for the playing song to exercise the same display/sync path.
