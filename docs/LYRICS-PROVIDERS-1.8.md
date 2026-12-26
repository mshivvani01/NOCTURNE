# Lyrics providers in 1.8.0

| Adapter | File | Registered | Enabled by default | Sync | Word timing |
|---|---|---|---|---|---|
| Musixmatch | `electron/lyrics/providers/musixmatchProvider.ts` | yes | **no** | LRC (subtitle) / TXT | not implemented (richsync) |
| LRCLIB | `electron/lyrics/providers/lrclibProvider.ts` | yes | **no** | LRC / TXT | no |

Both implement `RemoteLyricsProvider`; the unchanged `LyricsService` handles timeout, cancel, global budget and cool-down. Network I/O exists only in `providers/http.ts` (a test enforces this).
Adapters were written from the providers' public method names and **never run against the live services**; response shapes are covered by mocked tests only.

- **Sent:** title, artist, album (LRCLIB) / title, artist (Musixmatch) plus IP address. Nothing else (`SafeQuery`).
- **Caching:** lyric text is never stored (`textTtlMs: 0`); search metadata is kept 10 minutes in memory.
- **Timing labels:** provider LRC = line-estimated; Enhanced LRC = word-exact; TXT = unsynchronized (existing builder, tested).
- **Local library:** unchanged from 1.7 (import `.lrc`/`.txt` once, reused automatically; replace/refresh supported).
- **Matching:** unchanged from 1.7 (title/artist/duration/version; live/remix never auto-applied; medium/low confidence needs user choice).
- **Known limitations:** no live-API verification; Musixmatch richsync unsupported; the Musixmatch preview filter relies on the free-tier marker text and may need adjusting; no Windows testing.
