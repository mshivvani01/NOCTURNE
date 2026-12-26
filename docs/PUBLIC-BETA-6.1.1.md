# NOCTURNE 6.1.1 Public Beta
## Release limitations
Online lookup is intentionally disabled; the main process uses an empty provider registry and the renderer resolves only local files. No claim is made that the dormant third-party adapters have distribution authorization. The previous personal 6.1.0 EXEs are not included in this release. Binaries produced by CI are unsigned. Automated Windows packaging is not a substitute for a real Spotify Desktop playback test.

## Manual acceptance checklist (real Windows x64)
- [ ] Install Public Beta separately from earlier NOCTURNE; verify app launches, closes and uninstalls without disturbing Spotify or the personal version.
- [ ] Start Spotify Desktop; confirm other media sessions are ignored.
- [ ] Import an authorized timed LRC for the current track; check metadata match, timeline and English-only filtering.
- [ ] Pause/resume, seek backwards and forwards, and change tracks; check stale lyrics clear.
- [ ] Verify border glow flow, corner emphasis, F11, settings, reduced motion and window controls.
- [ ] With network disabled, verify local lyric playback works and no online provider is available.
- [ ] Repeat with portable edition. Compare SHA-256 hashes to release manifest first.
- [ ] Record OS, build, outcomes and redacted diagnostic details (no lyric text or private paths) in an issue.

Historical reports reflect earlier versions, not acceptance of 6.1.1.
