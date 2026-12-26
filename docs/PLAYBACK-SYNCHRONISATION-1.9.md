# Playback synchronisation (1.9.0)

## Where position comes from
Windows SMTC via the fixed read-only PowerShell script (`electron/media/smtcScript.ts`), polled every 1 s: title, artist, album, status, `Position`, `StartTime`/`EndTime`.
The script already adds `now - LastUpdatedTime` while playing. It never controls Spotify, captures audio or uses Spotify APIs. **Unverified on Windows** (authored on Linux).
SMTC fields vary by app/Windows version: any may be absent; the code treats position/duration/album as optional.

## Clock (`src/engine/playbackClock.ts`)
| Situation | Behaviour |
|---|---|
| Playing between reports | free-run at 1x from the last report + its observation time |
| Paused | hold the reported position |
| Report within 120 ms of prediction | ignored (no stutter) |
| 120 ms - 2 s drift | slew over 0.5 s; backward corrections are stretched so the clock never reverses or drops below half speed |
| > 2 s | treated as seek/restart: jump |
| Track change | clock reset; old position never reused |
| Invalid report (NaN, negative, > duration + 2 s, missing) | rejected; clock keeps estimating |
| No accepted report for 5 s while playing | quality `stale` (UI: "player position not updating") |
| ... 20 s | `unavailable`: position claimed as none; lyrics fall back to free-running with a note |
Duration clamps the position when known; unknown duration is safe.
`MusicSession.applySync` feeds the clock and passes the result to `timeline.syncTo(pos, playing, 0.35)`; the timeline's own clock runs between 1 Hz updates and the rAF loop is separate from React.

## Timing accuracy by lyrics format
| Format | Timing | Label |
|---|---|---|
| Enhanced LRC | exact supplied word times (as accurate as the file and the clock) | "word timing from file" |
| Standard LRC | line times exact, word times interpolated | "word timing estimated" |
| TXT | none; free-running presentation, play/pause only | "Unsynchronized text" |
| Provider results | only if a provider is actually enabled (none is by default) | per format above |

## Known limitations
Real-world clock error (SMTC report latency, Spotify's reporting quirks) is unmeasured; the thresholds are reasoned defaults, not tuned on a device. Seeking is followed only as fast as SMTC reports it (up to ~1 s).

## 1.9.1 update
The helper now reports every SMTC session; the main process follows **Spotify only** (`selectSession`, `electron/media/mediaProtocol.ts`). The position extrapolation `now - LastUpdatedTime` is bounded to 0 < delta < 6 h. Optional diagnostics: `PlaybackClock.diagnostics(at)` / `MusicSession.getDiagnostics()`. Still unverified on Windows; see `WINDOWS-VERIFICATION-1.9.1.md`.
