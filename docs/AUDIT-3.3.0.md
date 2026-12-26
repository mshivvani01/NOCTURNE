# NOCTURNE 3.3.0 audit (what was actually inspected)

Scope honesty: the authoring sandbox had no network and no Vitest, ESLint, Vite, Electron or `@types/*`. This audit is by **reading source** and by running pure-logic modules under a throwaway shim (not Vitest). Areas not read in this session are marked **NOT AUDITED**; their status below is only what earlier release documents claim.

## Read and verified in this session
- `electron/lyrics/`: `lyricsService.ts`, `lyricsProtocol.ts`, `remoteProvider.ts`, `providers/{http,lrclibProvider,musixmatchProvider,providerConfig,providerConfigFile,index}.ts`
- `src/services/lyrics/`: `lyricsResolver.ts`, `trackMatcher.ts`, `discoveryState.ts`; `src/services/musicSession.ts`, `nowPlayingView.ts`; `src/providers/lyrics/{types,ipcRemoteProvider,cachedProvider}.ts`; `SettingsPanel.tsx`, `NowPlaying.tsx` (read, not type-checked).

## Implemented and working (per source + tests that ran under the shim)
Event-driven track pipeline with a per-request identity; stale-result discard by request id; cancellation of the in-flight provider request on track change; provider rate-limit cool-down; timeouts; size limits; authorization gates (provider dormant without explicit enable + written-authorization reference + key); privacy-minimal query (title, artist, album, duration); conservative matcher (live/remix/acoustic/cover/sped-up never auto-applied).

## Defects found and fixed in 3.3.0
1. **Retrieved lyrics shown with no source credit.** `IpcRemoteProvider.load()` dropped `attribution`; nothing in the renderer displayed it. Fixed end to end.
2. **Matcher permanent tie.** Score clamped to 1.0 before comparison; an album match could not separate two otherwise-perfect candidates. Fixed (unclamped ranking).
3. **No code-level enforcement of the Musixmatch "do not enable until display obligations exist" rule.** Now enforced in the production registry.
4. **Musixmatch `restricted` lyrics and `lyrics_copyright` were ignored/misused** (copyright was returned as the attribution). Fixed.
5. **No provider health reporting.** Added.
6. **Hardcoded stale User-Agent version.** Single constant + test.

## Partially implemented / gaps that remain
- Musixmatch tracking script and "powered by" image/backlink: **not implemented** (deliberately; needs CSP/security review and an approved external-link path). Adapter stays blocked.
- LRCLIB adapter uses `/api/search` plus validation by the matcher. The signature endpoint (`/api/get`) is not used. Not live-tested.
- Automatic retrieval of *online* lyrics cannot work for any user until a provider is authorised and configured. This is an external dependency, not a code gap.
- Seeking back to the start of a track can be treated as a replay (carried over from 3.2.0 known limitations; not re-examined).
- Acceptance harness still names generated reports `*-3.1.1.md` (unchanged; no Windows run).

## NOT AUDITED in this session
Constellation/rendering engine, React rerender behaviour, frame timing, local lyrics library (backup/restore/export/recovery), SMTC helper and PowerShell scripts, Electron main-process lifecycle (close, Escape, minimize/maximize), packaging/installer configuration, IPC surfaces other than the lyrics channels. No change was made to them. Nothing is claimed about their current correctness beyond earlier reports.

## Risks (unchanged unless stated)
Security: see `SECURITY-REPORT-3.3.0.md`. Performance: **not measured** (`PERFORMANCE-REPORT-3.3.0.md`). Windows: **not tested** (`WINDOWS-ACCEPTANCE-3.3.0.md`).
