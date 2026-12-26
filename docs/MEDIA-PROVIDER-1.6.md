# Windows media provider (1.6)

**Mechanism.** Electron has no SMTC API. Options considered: (1) a native Node addon (adds an unmaintained or compiled dependency and a build toolchain),
(2) a bundled .NET helper exe (extra binary to build/sign), (3) the built-in Windows PowerShell 5.1 with the WinRT type
`Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager` (Windows 10 1809+). Option 3 was chosen: no new dependency, no extra binary,
isolated in one child process. Trade-off: ~1 s polling and a few tens of MB of PowerShell memory; PowerShell may be blocked by corporate policy.

**What it reads:** title, artist, album, playback status, position (`Position + (now - LastUpdatedTime)` while playing), duration, source app id.
**What it never does:** control playback, record/capture audio, touch the network, read lyrics (SMTC has none), or use Spotify credentials.

**Process model.** `powershell.exe` from `%SystemRoot%\System32\WindowsPowerShell\v1.0`, `shell:false`, `windowsHide`, script passed with `-EncodedCommand`
(a constant; only the parent PID, validated as an integer, is interpolated). The helper exits when the parent PID disappears; the provider also kills it on quit.
One JSON line per second: `{v:1,type:'snapshot',session,app,title,artist,album,status,positionMs,durationMs}`. Lines are length-capped, parsed defensively and sanitised.
**Failure handling:** exit/crash -> `unavailable` state, restart after 1, 2, 5, 10, 30 s; counter resets after 15 s of healthy running; after that the app shows
"Media information unavailable" and keeps working. Non-Windows: `unsupported-platform`.
**Spotify:** the desktop app usually publishes title/artist/album/status/position to SMTC; some fields (album, position accuracy) vary by version. Not verified here.

**1.6.1 status.** The provider code (`electron/media/*`) was re-read and its protocol/lifecycle logic re-tested with a fake child process (spawn failure, crash + backoff, exhaustion -> `unavailable`, stop kills the child, non-Windows -> `unsupported-platform`). The PowerShell script itself has **not been executed** (no Windows, no PowerShell available); whether SMTC returns correct metadata, positions and session-loss for Spotify is **unverified**. If the helper cannot run, the app reports `Media information unavailable`; it never pretends to detect media.
