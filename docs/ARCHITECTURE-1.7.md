# Architecture 1.7 — automatic lyrics discovery

```
Windows SMTC ──(unchanged 1.6)──► MediaTracker ──► MusicSession ──► LyricsTimelineEngine ──► Constellation (unchanged)
                                                      │  state machine: IDLE · DETECTING_TRACK · SEARCHING_LYRICS · MATCH_REVIEW ·
                                                      │                 LOADING_LYRICS · READY · NO_LYRICS · UNAVAILABLE · ERROR
                                                      ▼
                                                LyricsResolver  (priority order, per-provider timeout, abort, stale-token, confidence gate)
                                   ┌──────────────────┴───────────────────┐
                          LocalLibraryProvider (prio 0)        CachedProvider → IpcRemoteProvider (prio 50, "online")
                          user-imported files, offline         provider-aware LyricsCache     │ window.nocturne (preload, validated)
                                                                                              ▼ IPC (sender + strict payload checks)
                                                                                     LyricsService  (main process)
                                                                                       timeout · abort · cool-down · call budget
                                                                                              ▼
                                                                                     RemoteLyricsProvider[]   ← EMPTY in 1.7.0
```

## New / changed files
| Area | File | Role |
|---|---|---|
| Contract | `src/providers/lyrics/types.ts` | `CachePolicy`, `LyricsProviderError` (codes: unavailable, offline, timeout, rate-limited, unauthorized, error), availability, priority |
| Resolver | `src/services/lyrics/lyricsResolver.ts` | priority order, `bounded()` timeouts, abort, stale protection, **non-strong matches are never applied silently**, aggregated failure → `unavailable` vs `missing` |
| Matching | `src/services/lyrics/trackMatcher.ts` | + version tags (live / remix / acoustic / instrumental / demo), `matchConfidence()`; explicit/clean/remaster are neutral |
| State machine | `src/services/lyrics/discoveryState.ts` | pure transition table + status wording; invalid transitions are rejected |
| Session | `src/services/musicSession.ts` | state machine integration, duplicate-search guard, bounded retry with back-off / Retry-After, `retryIfUnavailable()` (online event), settings reaction, import replaces same-song entry |
| Cache | `src/services/lyrics/lyricsCache.ts`, `src/providers/lyrics/cachedProvider.ts` | metadata and text stored separately, per-provider policy, TTL, offline serving of valid entries only, clear |
| Settings | `src/services/settings.ts`, `src/components/SettingsPanel.tsx` | automatic-discovery switch, per-provider switches, library list + delete, clear cache, import |
| Bridge | `src/providers/lyrics/ipcRemoteProvider.ts`, `electron/preload.ts` | 4 new whitelisted calls; replies rebuilt field by field |
| Main | `electron/lyrics/{lyricsProtocol,remoteProvider,lyricsService,providers}.ts`, `electron/main.ts`, `electron/security.ts` | strict request parsing, service layer, 4 IPC channels |

## Behaviour guarantees (each covered by tests)
- A track change clears the old timeline **synchronously**; a result for the previous song is dropped (token + track key).
- Weak / ambiguous / different-version results go to **MATCH_REVIEW** (title · artist list). Nothing is shown until the user picks.
- "Provider has no such song" (`NO_LYRICS`) is distinct from "provider could not answer" (`UNAVAILABLE`, with retry), "needs choice" and "plain text only" (shown as *not timed to the song*).
- No provider configured → the online adapter reports *not-configured* and is skipped silently: the user sees "No lyrics available" and the import option, never a fake failure or fake result.
- Estimated line timing is labelled *estimated*; word-exact appears only for enhanced-LRC word tags (unchanged 1.6 timeline engine, parser and constellation renderer).
- Windows SMTC provider, constellation renderer, playback controls, window controls, LRC/TXT parser, timeline engine are untouched.

## Local lyrics library
`LyricsLibrary` (1.6) in `localStorage` → Chromium *Local Storage* inside NOCTURNE's app-data folder (normally `%APPDATA%\NOCTURNE\Local Storage`; **verify on Windows**), removed on uninstall. 1.7 adds: importing a song already present replaces it (no duplicates), keeps its explicit track association, library list + delete in Settings, local entries are asked first (priority 0).
