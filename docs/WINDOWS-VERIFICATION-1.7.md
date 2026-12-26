# Windows verification (1.7.0) — not yet performed

Run on Windows 10/11 x64 with Spotify (or any SMTC player): `npm ci`, `npm run dist`, install `release\NOCTURNE-Setup-1.7.0.exe` (unsigned: SmartScreen → More info → Run anyway), then:

1. Launch → demo works with no music (press Play; Space toggles).
2. Play a song in Spotify → Now Playing shows title/artist/album; status line reads **"Finding lyrics…" → "No lyrics available"** (expected: no online provider in this build).
3. Settings (link under Now Playing): shows "No online lyrics provider is available in this build…"; the automatic-discovery switch toggles and persists after restart.
4. **Import lyrics…** → choose an `.lrc` for the playing song → status **"Lyrics ready"**; constellation follows playback; pause/resume freezes/continues; seek in Spotify re-syncs within the periodic position update.
5. Skip to another song → old words disappear immediately; no old lyrics flash. Return to the first song → its lyrics load by themselves (local library), no re-import.
6. Re-import another file for the same song → Settings shows **one** entry (replaced). Delete it in Settings → lyrics no longer found.
7. Close Spotify → constellation stays, clock pauses. Song with missing metadata → "Media information unavailable", no stale lyrics.
8. Plain `.txt` import → label "not timed to the song". Line-timestamped `.lrc` → label says word timing is estimated.
9. Restart NOCTURNE → local library persists (look under `%APPDATA%\NOCTURNE\Local Storage`).
10. Uninstall → app data removed.
Record results in a copy of this file; until then the Windows behaviour is **unverified**.
