# Automatic lyrics architecture (3.2.0)

## 1. Diagnosis: why 3.1.1 did not retrieve lyrics automatically
Inspected: `electron/lyrics/*`, `electron/lyrics/providers/*`, `electron/media/*`, `src/providers/lyrics/*`, `src/services/lyrics/*`, `src/services/musicSession.ts`, `src/hooks/useMusicSession.ts`, `src/hooks/useLyricsTimeline.ts`, `src/engine/lyricsTimelineEngine.ts`, `electron/main.ts`, `electron/preload.ts`, Settings/NowPlaying components.

**The automatic chain was already implemented and wired** (SMTC -> `MediaTracker` -> `MusicSession.onTrackChange` -> `LyricsResolver` -> `LocalLibraryProvider` / `CachedProvider(IpcRemoteProvider)` -> validated IPC -> `LyricsService` -> adapters -> `buildTimeline` -> `LyricsTimelineEngine` -> constellation). A rewrite was neither needed nor done. The reasons nothing was retrieved online:

| # | Missing integration point | Evidence | 3.2.0 action |
|---|---|---|---|
| 1 | Both adapters are **dormant** until `NOCTURNE_<P>_ENABLED=1`, a written-authorization reference and (Musixmatch) a key exist. No authorization exists for this project. | `providerConfig.ts`, `index.ts` | **Kept.** This is the one real blocker for live retrieval and cannot be removed in code. |
| 2 | The gate could only be opened with **environment variables**, which a Start-menu / shortcut launch of a packaged Windows app does not realistically have. An operator who *does* hold a permission had no practical way to apply it. | `main.ts` called `createRemoteProviders()` with `process.env` only | Added `<userData>/lyrics-providers.json` (`providerConfigFile.ts`), feeding the **same** gate. |
| 3 | With nothing configured the resolver skipped every online provider silently and returned `missing`, so the UI said **"No lyrics available"** - untrue, nobody had looked. | `lyricsResolver.ts` | New `not-configured` result, `NOT_CONFIGURED` state, wording "No online lyrics provider is set up" / "Online lyrics lookup is off", import offered. |
| 4 | When lyrics were missing, the built-in **demo** was loaded and its "Press play to begin the demo" prompt and playback bar appeared on top of a detected Spotify track. | `App.tsx` | Hidden while a track is detected. |
| 5 | Matcher: two strong candidates always forced a prompt (even when one was clearly closer), and "cover" recordings were not recognised as a different version. | `trackMatcher.ts` | Score-lead rule (>= 0.05), `cover` version tag. Ties still ask. |
| 6 | No test drove the real chain (session + resolver + cache + IPC validation + service) with a provider. | tests | `automatic320.test.ts`. |

## 2. Lifecycle (as implemented)
```
SMTC event (title, artist, album, duration, status, position)      electron/media/*  (read-only PowerShell/WinRT helper, Spotify only)
  -> MediaTracker: sanitise, trackKey = normalised title|artist|album  src/services/media/mediaTracker.ts, lyrics/trackMatcher.ts
  -> track-change: clock.reset(), clear retry, timeline.clear() NOW (old lyrics can never linger), new request id
  -> MusicSession.resolveCurrent  (duplicate lookups for the same trackKey are not started)
       LyricsResolver (token + AbortController; a newer resolve() aborts and 'stale'-s the older one)
         1. LocalLibraryProvider (pinned > matched)                      offline, always first (priority 0)
         2. CachedProvider(IpcRemoteProvider)  (priority 50)
              cache: search metadata TTL (10 min, memory); lyric TEXT only if the provider policy allows (default: never)
              offline  -> LyricsProviderError('offline')  (no request)
              IPC (validated both ways) -> LyricsService (main process)
                 providers by priority; each call bounded by timeout, abort, per-window call budget, per-provider cooldown
                 Musixmatch (10) then LRCLIB (20); a failing provider falls through to the next
       matchTrack: strong + clear lead -> apply; otherwise -> user chooses; nothing plausible -> missing
  -> parse (LRC / enhanced LRC / TXT) -> buildTimeline -> timeline.load -> constellation scenes
  -> applySync: PlaybackClock -> timeline.syncTo (LRC) | freeRun (TXT); pause/resume/seek follow the player
```
Failure handling: timeout, rate-limit (cooldown + `Retry-After`), offline, empty result, malformed response (sanitised on both sides; collapses to `error`), at most 5 automatic retries with exponential back-off (15 s .. 120 s), all cancelled on track change.

## 3. UI states
Detecting track -> Finding lyrics -> Loading lyrics -> Lyrics ready (timing label: word timing from file / estimated / not timed) | Choose a matching version | No lyrics available (providers asked, nothing found) | **No online lyrics provider is set up** / **Online lyrics lookup is off** (3.2.0) | Offline · lyrics source unavailable | source busy / not responding · will retry | Lyrics could not be loaded. Manual import is offered in every non-ready state.

## 4. Synchronisation honesty
Word times are never invented. Enhanced LRC = exact (`word-exact`); line LRC = words interpolated and labelled estimated; TXT = free-running pace that follows only play/pause and is labelled not timed to the song.

## 5. Security and privacy (unchanged architecture)
Credentials only in the main process (env or `lyrics-providers.json`, read once at start, never logged, never in IPC replies - tested); strict host allow-list per adapter (`api.musixmatch.com`, `lrclib.net`), https only, no redirects, 512 KiB response cap, 8 s timeout, abort; IPC payloads validated with exact key sets; only title/artist/album/duration leave the machine (plus the IP address inherent to any request). No Spotify OAuth, scraping, unofficial endpoints or audio capture.
