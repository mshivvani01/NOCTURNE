# NOCTURNE 3.0.0 user guide

NOCTURNE turns lyrics into a constellation while Spotify Desktop plays. It only **reads** what Windows says is playing; it never controls, starts or stops Spotify, and needs no Spotify login.
**Status: Windows/Spotify behaviour has not yet been verified on real hardware (see `END-TO-END-ACCEPTANCE-3.0.0.md`).**

## Using it
1. Start NOCTURNE, then play a song in Spotify. 2. If matching lyrics are in your library they load automatically. 3. Escape closes panels; the last Escape closes the app. Closing NOCTURNE does not stop Spotify.

## Importing lyrics (Import / Library)
- `.lrc` or `.txt`, UTF-8, up to 256 KB. UTF-16 and binary files are refused with a message.
- **Enhanced LRC** (`[00:10.00]<00:10.00>Hello <00:10.40>world`): exact word times. **Standard LRC**: line times; word timing is shown as *estimated*. **TXT**: unsynchronized; it only follows play/pause.
- Timestamp forms: `[mm:ss]`, `[mm:ss.xx]`, `[mm:ss:xx]` (hundredths), `[h:mm:ss.xx]` (hours need the dot fraction). `[offset:+/-ms]` is honoured.
- Hidden direction/zero-width characters are removed.

## Library and recovery
Up to 200 entries. Backups rotate through 5 slots. If the library is damaged NOCTURNE keeps the damaged data aside; "Recover lyrics..." shows a preview, lets you pick entries and only **merges** (never replaces a healthy library); you can undo. Export/Import a backup `.json` from the Library.

## Troubleshooting
- *No song detected*: Spotify Desktop must be running and playing; some other media app may be "current" but is ignored. If Windows reports the helper unavailable, NOCTURNE retries every minute.
- *Wrong lyrics*: pick the right entry in the match chooser or edit the entry's title/artist.
- *Words out of sync*: standard LRC is estimated; use Enhanced LRC for exact words.

## Privacy
Nothing leaves your computer: no telemetry, no accounts, online lyric lookup is off in a normal install. Diagnostics export is redacted and only written where you choose.

## Windows installation
See `INSTALL.md`. The installer is unsigned and must be built on Windows; none ships with this source archive.
