# Diagnostics (2.0.1)
Settings -> Open diagnostics (refreshes every second; Refresh forces it). Sections: media session, playback clock, lyrics, constellation, providers.
**Measured** (render loop): frame rate over the last 2 s (needs >= 8 recent frames), worst frame gap, visible word count, dust-particle count, loop running/idle. The loop deliberately drops to 15 fps when everything has settled; the report says so ("idle") so a low number is not mistaken for a fault. No 60 FPS claim is made; read the number on your hardware.
**Unavailable by design:** matching confidence and last provider request result (the app does not retain them).
Clear restarts the frame measurement (media/clock values are live state, not history). Copy summary and Export redacted report omit song title/artist/album, lyrics, file paths and credentials; export goes through a validated IPC (header required, <= 100 000 chars, rejects Windows drive paths) and a native save dialog chosen by the user.
All of this is unverified in a running app.
