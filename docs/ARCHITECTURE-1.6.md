# NOCTURNE 1.6 architecture

```
Windows SMTC ──(read-only PowerShell helper)──> electron/media/WindowsMediaProvider
   main process: parse + sanitise ──IPC push (validated)──> preload (field whitelist) ──> src/providers/media/ipcMediaProvider
renderer:  MediaTracker (dedupe, events) ──> MusicSession ──> LyricsResolver ──> LyricsSourceProvider[]  (LocalLibraryProvider today)
                                   │                                     └─> LyricsDocument (lrc | txt)
                                   │                                          └─> lyricsToTimeline (segment, normalise, interpolate, scenes)
                                   └──> LyricsTimelineEngine (clear / seek / syncTo / freeRun) ──> useLyricsTimeline ──> ConstellationEngine
```
| Concern | Location |
|---|---|
| Media metadata provider (Windows) | `electron/media/` (+ renderer seam `src/providers/media/`, types `src/types/media.ts`) |
| Lyrics provider contract + local provider | `src/providers/lyrics/` |
| Lyrics parsing (LRC, plain text), library, matcher, resolver | `src/services/lyrics/` |
| Timestamp normalisation, word segmentation, timeline adapter, scenes | `src/services/timeline/` |
| Orchestration (track change, stale responses, demo fallback) | `src/services/musicSession.ts` |
| View-model for Now Playing | `src/services/nowPlayingView.ts` |

Boundaries: the Windows provider knows nothing about lyrics or the renderer; the constellation knows only words and indices; `MusicSession`
receives every collaborator by injection (tested with fakes). Existing abstractions were extended, not duplicated: `LyricsTimelineEngine`,
`ConstellationEngine`, `electron/security.ts` (channel names/policy). `src/providers/types.ts` (1.5 seams) is kept for the demo.

**Long songs:** a song is split into *scenes* (~24-40 words, on line boundaries / long gaps); the constellation shows one scene at a time and fades the next one in.
**Replacing estimated timing:** implement a new producer of `TimelineBuild` (words with real times, `timingMode: 'word-exact'`); nothing downstream changes.
**Sync model:** the media position (extrapolated with SMTC `LastUpdatedTime`) is followed by the local word clock; drift < 0.9 s is ignored, larger jumps re-seek.
Plain text never follows the position, only play/pause.

## Lyrics-import pipeline (1.6.0, hardened in 1.6.1)
`renderer click -> preload.importLyricsFile() -> ipcMain.handle('nocturne:lyrics-import')` (trusted sender, empty payload) `-> native dialog (main) -> open + fstat + bounded read -> validateLyricsFile (extension, size, UTF-16/NUL/UTF-8, control-char sanitising) -> { ok, fileName(base), kind, text } -> preload cleanImport -> renderer parseLyricsImportResponse -> importPreview -> LyricsLibrary (localStorage)`.
The renderer never sends a path; the path never leaves the main process.
