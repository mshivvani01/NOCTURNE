# Diagnostics (2.0.0)

Settings -> Open diagnostics. Refreshes every second. Sections: media session, playback clock, lyrics, constellation, providers.
Every value that is not measured is shown as `unavailable`: matching confidence (not retained after resolution), frame rate, visible words, particles and animation state (no probe exists in this build), last provider request result.
**Copy redacted report** puts text on the clipboard that omits song title/artist/album, lyrics, file paths and credentials (providers show id, name, configured/state/authorization only). The on-screen view does show the current track. Clipboard failure is reported, not hidden. There is no file export.
Provider status comes from the existing main-process provider list; no secrets cross to the renderer.
