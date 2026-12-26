# Playback synchronization 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.. Real Spotify: BLOCKED.

## Pipeline (re-read this release)
helper snapshot (1 line/s) -> `parseHelperLine` + `selectSession` -> main `sameMediaState` de-dup (1 s position resolution) -> IPC -> `MediaTracker` (track-change / status-change / position / session-lost events) -> `MusicSession.applySync` -> `PlaybackClock.observe/read` -> `timeline.syncTo(pos, playing, 0.35 s)`.

## Findings
- Initial position, play/pause hold, resume, seek (> 2 s jump = `seek`, 0.12-2 s = slew, <= 0.12 s ignored), invalid/missing position (clock keeps estimating, `stale` after 5 s, `unavailable` after 20 s) and duration clamping are implemented in `playbackClock.ts` as pure, tested code.
- `onTrackChange` resets the clock and clears the previous song's timeline **before** the new lookup starts; a lookup result is dropped if the track key changed meanwhile (`id !== requestId || key !== snapshot.trackKey`). Stale lyrics therefore cannot continue after a new track is detected.
- A session that exposes no title clears the music timeline and restores the demo. A vanished session pauses the timeline and keeps the last picture.
- No arbitrary timers stand in for playback: the only timers are the helper restart/watchdog and the lyrics-lookup retry.
- No new synchronization defect was found in this pass. The one change that touches this path is NOC-300-01 (detection recovery after repeated helper failure).

## Not verified
Accuracy against real Spotify (drift, seek latency, track-change latency, ad breaks, podcast episodes, gapless transitions). The stated clock accuracy (~0.1-0.3 s) is a design target, **not** a measurement. End-of-lyrics/end-of-track visuals were not re-checked.
