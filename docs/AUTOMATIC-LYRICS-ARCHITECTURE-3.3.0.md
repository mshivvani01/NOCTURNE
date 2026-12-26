# Automatic lyrics architecture, 3.3.0 (delta over 3.2.0)

Unchanged: SMTC -> normalised track identity -> local library -> valid cache -> authorised provider (IPC, main process) -> matcher -> parse -> timeline -> constellation. A new track cancels the previous request and clears the previous lyrics synchronously.

## Changes
1. **Credit channel.** `RemoteLyricsText{attribution,copyright,backlinkUrl}` -> `LyricsLoadResponse` (sanitised in `lyricsProtocol.ts`) -> `IpcRemoteProvider` -> `LyricsDocument.credit` -> `LyricsState.credit` (phase `ready` only) -> `nowPlayingView().credit` -> `NowPlaying` line. Local-library lyrics carry no credit. The credit is cleared with the lyrics on a track change.
2. **Provider health.** `LyricsService` records per-provider outcomes in `guarded()`; `listProviders()` returns `health`. Cancellations by a track change are not failures. Health is in-memory only, carries no content or secrets.
3. **Obligation gate.** `providers/index.ts` wraps Musixmatch with `withObligations`; while `MUSIXMATCH_PENDING_OBLIGATIONS` is non-empty it is never configured and never called. New provider state `obligations-pending`.
4. **Matcher ranking** uses the unclamped score; lead margin compared after rounding.

## Provider abstraction (already present, now documented)
`RemoteLyricsProvider` interface: id, authorization, dataTransmitted, attribution, priority, cachePolicy, `isConfigured`, `dormantReason`, `obligationsPending`, `search`, `load`. Registry in `providers/index.ts`; priority ordering, fallback across providers, per-provider cool-down, cancellation and now health live in `LyricsService`. A new licensed provider is added by implementing the interface and registering it.
