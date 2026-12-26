# 6.1.1 Public Beta

- Correct project attribution and separate public-beta application identity.
- Disable online lookup at both the main-process and renderer boundaries; preserve local lyric sync and 6.1.0 visual features.
- Update public onboarding and installation information; add free CI release workflow and checksum checks.
- Final real Windows/Spotify acceptance remains pending.

# Changelog

## 6.1.0 (Final English Intelligence, Zero Demo Fallback & Production Packaging; Windows + Spotify acceptance externally pending)
- **Fixed Defect A & D (Unfiltered English Bypass & Centralized Boundary):** `detectLyricsLanguage` now always filters ambiguous/unverified lines even when overall classification is `'english'`, and `enforceEnglishPolicy()` serves as the single validation/sanitization boundary across `LyricsResolver`, `MusicSession`, `LyricsLibrary`, and `LyricsCache`.
- **Fixed Defect B (Dictionary Collisions):** Removed legitimate English words (`dare`, `sore`, `mere`, `grand`, `hum`, `sin`, `era`, `encore`, `per`, `bam`, `van`, `koi`, `hindi`, `ima`, `nee`, `sim`, `belle`, `beau`, etc.) from `STRONG_FOREIGN_LATIN_MARKERS` into `CONTEXTUAL_FOREIGN_MARKERS` and added them to `ENGLISH_WORDS`, preventing false rejections of English sentences.
- **Fixed Defect C (Minority Foreign Leakage):** Verified suppression of 99 EN + 1 Tamil, 20 EN + 1 Spanish, English + Korean/Hindi/Japanese/Romanized sections, and embedded foreign phrases.
- **Eliminated Active-Session Demo Fallback:** Removed `fallBackToDemoIfMusic()` from `MusicSession`; during an active Spotify session, missing, unsupported-language, instrumental, or unavailable tracks clear the constellation and show honest status instead of unrelated demo lyrics. Guarded `App.tsx` startup demo load against active media sessions.
- **Performance & Evaluation:** Added LRU memoization (`detectLyricsLanguageCached`) and evaluated 1,040 diverse samples (`src/data/evalDataset500.ts`, `src/__tests__/languageEval500.test.ts`).
- **Windows Packaging & Acceptance Utility:** Added `VERIFY-NOCTURNE-WINDOWS.ps1` and built `NOCTURNE-Setup-6.1.0.exe` and `NOCTURNE-6.1.0-Portable.exe`.

## 4.1.0 (English Lyrics Intelligence, Privacy Onboarding Enforcement & Windows Packaging; Windows + Spotify acceptance externally pending)
- **Strict Multi-Stage English-Only Language Intelligence (`src/services/lyrics/languageDetector.ts`):** Added offline `franc-min` trigram statistical detection alongside Unicode script detection, foreign diacritics, expanded Romanized non-English markers (Tamil, Hindi, Telugu, Malayalam, Kannada, Korean, Japanese, Spanish, French, Portuguese, German, Italian, Indonesian/Malay/Tagalog), intra-line foreign phrase suppression, and independent section-level validation. Completely eliminates the majority-language acceptance loophole (e.g., 3 English + 1 Tamil/Spanish line is classified `mixed`, foreign sections suppressed with original timestamps preserved). Evaluated on 400 synthetic samples (`src/__tests__/languageEval410.test.ts`).
- **Privacy & Consent Enforcement (`src/services/settings.ts`, `OnboardingModal.tsx`, `App.tsx`, `useMusicSession.ts`):** `autoDiscovery` now defaults to `false` until explicit onboarding consent (`settings.canUseOnlineLyrics()`), enforcing zero pre-consent network requests even when upgrading from V4.0.0 settings.
- **Caching & Sync Hardening (`lyricsCache.ts`, `cachedProvider.ts`, `musicSession.ts`, `playbackClock.ts`):** Upgraded `LyricsCache` to `v2` (persisting `kind`, `credit`, `trackKey`, `languageClass`, `syncQuality`, deduplicating by `trackKey`, revalidating legacy `v1` entries on load); enforced `detectLyricsLanguage` on manual imports and resolved results; added out-of-order sample rejection in `PlaybackClock.update()`.
- **Packaging & Docs:** Bumped version and `NOCTURNE/4.1.0` User-Agent; added Windows Portable target (`NOCTURNE-4.1.0-Portable.exe`) alongside NSIS (`NOCTURNE-Setup-4.1.0.exe`); resolved V4.0 documentation contradictions regarding LRCLIB and installer status.
- **Windows + Spotify acceptance:** Externally pending on Windows (cannot execute real `Spotify.exe` SMTC on Linux).

## 4.0.0 (Automatic English Spotify Lyrics Synchronization; Windows + Spotify acceptance NOT performed)
- **Automatic Lyrics Retrieval (LRCLIB):** Enabled LRCLIB by default (`readLrclibConfig` in `providerConfig.ts`, opt-out via `NOCTURNE_LRCLIB_ENABLED=0`) using `GET /api/get` signature lookup (with artist + duration) and `GET /api/search` + normalized fallback, `503 ServerOverloaded` Retry-After + jitter retry, `429` cooldown, `instrumental: true` detection, Enhanced LRC word-sync extraction from `lyricsfile`, in-memory record cache, and `NOCTURNE/4.0.0` User-Agent. Musixmatch remains gated (`obligations-pending`).
- **Strict English-Only Language Intelligence:** Added offline `src/services/lyrics/languageDetector.ts` (`english`, `non-english`, `mixed`, `instrumental`, `unknown`). Rejects non-Latin scripts (Tamil, Hindi, Telugu, Malayalam, Korean, Japanese, Chinese, Arabic, Cyrillic, etc.) and romanized non-English lyrics; displays `"NOCTURNE currently supports English lyrics only."` for non-English songs; filters mixed-language tracks to English sections with original timestamps preserved; suppresses uncertain/unknown-language lyrics.
- **Matching, Sync & Session Controller:** Added `sped-up`/`nightcore` and `slowed`/`reverb` version separation and configurable `autoAcceptThreshold` (`0.75..0.98`) in `trackMatcher.ts`; fixed `mediaTracker.ts` seek-to-start so it emits `position` instead of re-fetching lyrics; added `timingOffsetMs` (`-5000..+5000 ms`) in `settings.ts` and `musicSession.ts`; added `unsupported-language` and `instrumental` states in `discoveryState.ts` and `musicSession.ts`; preserved `credit` in `CachedProvider`.
- **UI & Onboarding:** Added `OnboardingModal.tsx` (one-click Automatic English Lyrics vs. Offline Mode), Spotify SMTC status badge in `NowPlaying.tsx`, and English-only toggle, timing offset slider, and auto-match threshold slider in `SettingsPanel.tsx`.
- **Windows + Spotify acceptance:** NOT performed on Linux (awaiting Windows execution via `acceptance/windows/Run-Acceptance.ps1`).

## 3.3.0 (engineering increment; online providers still DORMANT; real Vitest/lint/build/installer/Windows/Spotify NOT run)
- Fixed: retrieved lyrics were displayed with NO source credit (`IpcRemoteProvider` discarded the attribution). Attribution, rights-holder copyright and provider backlink now travel provider -> IPC -> document -> session -> Now Playing. The backlink is validated (plain https only) and shown as text; NOCTURNE never opens or fetches it.
- Fixed (matcher): scores were clamped to 1.0 before comparison, so an album match could never separate two otherwise-perfect releases (permanent tie). Ranking and the "clearly ahead" test now use the unclamped score; the public score is unchanged.
- Added: Musixmatch is held dormant by code (`obligations-pending`) until the tracking script and "powered by" backlink obligations exist, regardless of configuration. The adapter now honours `restricted` (withheld lyrics are never shown) and returns `lyrics_copyright` and a validated backlink.
- Added: per-provider health (idle / healthy / degraded / cooling-down, failure code, time) shown in Settings. A request cancelled by a track change is not counted as a provider failure.
- Changed: provider User-Agent is one constant (`NOCTURNE/3.3.0`) checked against package.json by a test. `release320.test.ts` exact-version pins relaxed (superseded by `release330.test.ts`); `automatic320.test.ts` now expects `obligations-pending` for a fully configured Musixmatch; the old assertion encoded the behaviour this release removes.
- Tests: `provider330.test.ts`, `matching330.test.ts`, `release330.test.ts`.
- NOT done: constellation/engine review, performance measurement, library hardening, Windows lifecycle review, installer, any live provider call, any Windows/Spotify run. See `docs/AUDIT-3.3.0.md`.

## 3.2.0 (automatic lyrics pipeline; online providers still DORMANT; Windows + Spotify acceptance NOT performed)
- **Finding:** the chain SMTC -> track identity -> resolver -> provider -> timeline -> constellation was already wired in 3.1.1. Online retrieval did not happen because (1) both providers are dormant behind the authorization gate (kept), (2) a packaged Windows app had no practical way to satisfy that gate (environment variables only), and (3) the "nobody was asked" case was reported as "No lyrics available". Details: `docs/AUTOMATIC-LYRICS-ARCHITECTURE-3.2.0.md`.
- Added: `not-configured` resolver result, `NOT_CONFIGURED` discovery state and UI wording ("No online lyrics provider is set up" / "Online lyrics lookup is off"), with the manual-import fallback offered. Four older tests that asserted the misleading "missing"/"No lyrics" outcome were updated on purpose.
- Added: optional `<userData>/lyrics-providers.json` (main process only, 16 KB cap, never logged, environment variables win). It is translated into the same `NOCTURNE_*` values: explicit `enabled: true` + written-authorization reference (>= 8 chars) + (Musixmatch) API key are all still required. Nothing is created automatically.
- Changed (matcher): `cover` / `tribute` / `made famous by` titles are a different recording (never auto-applied); a candidate is applied silently only when it is strong **and** leads every other high-scoring candidate by >= 0.05 (closer duration or album match); ties stay "choose". Previously two strong candidates always asked.
- Changed (UI): while a track is detected and no lyrics are loaded, the demo prompt and demo playback bar are hidden (the demo is never shown as that song's lyrics). Settings gained a data-transmission/privacy note and a "no provider set up" note.
- Changed: provider User-Agent strings now say 3.2.0; version 3.2.0 in package.json, lockfile, README, INSTALL. `harness311.test.ts` no longer pins the literal 3.1.1 (it checks agreement; the exact pin is `release320.test.ts`). The Windows acceptance harness still names its generated reports `*-3.1.1.md` (unchanged on purpose; no Windows run was made).
- Tests: `automatic320.test.ts` (real MusicSession -> resolver -> cache -> IPC bridge -> LyricsService chain with a fake main-process provider; gates; matcher; sync; constellation) and `release320.test.ts`.
- NOT done: any live provider call, any real Windows / Spotify run, installer, code signing, Musixmatch display requirements (tracking script, backlink image, country restrictions) which must be implemented before that provider is activated.

## 3.1.1 (acceptance-harness hardening; NO features, NO UI change)
- Electron smoke: the four "failing" window-state checks (launches maximized / max button says Restore / Maximize click / Minimize click) were reproduced and traced to **no window manager under Xvfb** (environment, not an app defect; identical in 3.0.0). `scripts/smoke-electron.cjs` now detects the missing window manager and reports exactly those four as **BLOCKED** (assertions unchanged, never PASS, exit code 3). With openbox: 31/31, exit 0. Still requires a Windows run for a real result.
- Windows harness: `runId`, `runStatus` (`in-progress`/`complete`/`interrupted`), `endedAt`, per-scenario `executionId`; scenarios not executed in an interrupted run are recorded BLOCKED; the classifier refuses to accept anything but a complete, unfiltered run.
- Process independence: a Spotify PID/start-time change alone no longer fails a scenario or counts as proof of restart; it needs corroboration (absent process snapshot or observer session gap); facts are recorded either way.
- Reports: new "four classes" evidence summary (A automated / B Windows OS integration / C real Spotify / D BLOCKED); generator now writes `*-3.1.1.md` and leaves 3.1.0 reports untouched.
- Tests: `harness311.test.ts` (+ two new simulated-helper modes: `wrong-schema`, `huge-line`): invalid output, duplicate-start prevention, real SIGKILLed-parent orphan guard, run integrity, static PowerShell 5.1/safety contract.
- Security: `npm audit fix` bumped the transitive dev dependency `cross-spawn` 7.0.6 -> 7.1.2 (critical advisory GHSA-ghv9-86vm-4v8m, Windows batch-file command injection). Lockfile-only; 0 vulnerabilities.
- Windows + Spotify acceptance: **NOT performed. Every real-Windows scenario is BLOCKED.**

## 3.1.0 (Development Build; Windows + Spotify acceptance NOT performed - all real-Windows tests BLOCKED)
- Fixed (NOC-310-01): the helper watchdog was re-armed by ANY stdout bytes. A helper printing only malformed output kept the last track on screen indefinitely and was never replaced. The watchdog is now re-armed only by a line that parses as a valid helper message; otherwise the helper is killed, `unavailable` is published (stale metadata withdrawn) and it is retried with the normal backoff. Regression tests fail on the old behaviour (mutation-checked).
- Added: structured helper lifecycle events (`spawn`, `first-output`, `exit` with code/signal, `error`, `watchdog`, `retry-scheduled`, `retry-suppressed`, `healthy-reset`, `stop`) via an optional `onLifecycle` observer. Events carry pids and delays, never track metadata. No behaviour change when unused.
- Added: opt-in acceptance log (`NOCTURNE_ACCEPTANCE_LOG=<absolute path>.jsonl`; OFF by default, size-capped, local file only).
- Added: marker comment in the SMTC helper script so the harness can recognise NOCTURNE's helper. The script is still read-only and still never names Spotify.
- Added: `acceptance/windows/` harness (PowerShell orchestrator, independent read-only SMTC observer, process inspection, safe own-process termination guard, provider-level fault runner), `scripts/acceptance/*` (latency correlation, derived-scenario evaluation, classifier, report generator, release-gates recorder).
- Added: tests `helperLifecycle310`, `helperProcess310` (real OS processes, simulated helper), `windowsOnly310` (real PowerShell; skipped off Windows), `acceptance310` (classifier, correlation, reports, harness safety scan, PowerShell parse).
- Changed: version 3.1.0. `release300.test.ts` no longer pins the literal version (it asserts package.json, lockfile and README agree); the exact 3.1.0 pin lives in `release310.test.ts`. No test was weakened otherwise.
- Documented behaviour: seeking back to the very start while playing is treated as a restart (new track-change for the lyric timeline).
- Not done: any real Windows / Spotify run, installer, code signing.

## 3.0.0 (Development Build; Windows/Spotify acceptance not performed)
- Fixed (NOC-300-01): the Windows media helper was restarted five times and then abandoned for the rest of the session; it now keeps retrying every 60 s while reporting `unavailable`, so a transient failure recovers without restarting NOCTURNE.
- Fixed (NOC-300-02): `[mm:ss:xx]` / `<mm:ss:xx>` timestamps (colon-separated hundredths) were read as hours:minutes:seconds (`[01:23:45]` became 5025 s). Three-part stamps are now hundredths; hours need a dot fraction (`[1:02:03.5]`).
- Fixed (NOC-300-03): bidi override/isolate, LRM/RLM, zero-width and C1 control characters are stripped from LRC lines, plain-text lines and library metadata on every path (they were only stripped on file import, so a restored backup could carry them).
- Tests: new `release300.test.ts`; older version-pin tests accept 2.x/3.x (exact 3.0.0 asserted in release300).
- Not changed: no Windows installer, no real SMTC/Spotify run, no new features. See `docs/` 3.0.0 reports.

## 2.3.0 (partial release; Linux-verified only - NOT the full finalization)
### Fixed
- **NOC-230-01 (High, accessibility/keyboard): Tab escaped the Library dialog while the recovery view was open.** The Library's own controls stay mounted inside `<div hidden>` during recovery, but `focusableIn()` only checked each element's own `hidden` attribute, so the hidden "Close" button counted as the dialog's last control and the Tab trap never wrapped; Tab from "Cancel" landed on the title-bar Minimize button. `focusableIn` now ignores elements with a hidden / aria-hidden ancestor.
- **NOC-230-02 (Medium, accessibility): focus was lost to the page body whenever a recovery step changed** (Preview, Back, result, close). Each recovery step container is now focusable and receives focus when the step changes; closing recovery returns focus to "Recover lyrics…" (or the dialog if it is disabled).
### Verified (no code change)
- The 4 window-state smoke failures reported in 2.2.0 were an environment gap, not an app defect: with Xvfb + Openbox the unchanged `smoke:electron` passes 31/31; `smoke:escape` 20/20; `smoke:a11y` 10/10.
### Added
- `scripts/smoke-recovery.cjs` / `npm run smoke:recovery`: drives the REAL rendered recovery flow in Electron (seeded truncated library, copy list, preview, per-entry checkboxes, Select all/none, Escape stepping, Tab/Shift+Tab containment, focus placement, confirm, result announcement, Undo, preserved copy). 24 checks.
- 5 regression tests in `src/__tests__/release230.test.ts`.
### Changed
- Version 2.3.0 in package.json, lockfile, README, INSTALL. `release220.test.ts` no longer pins the exact version (any 2.x; exact 2.3.0 is asserted in `release230.test.ts`).
### Not done / NOT verified
Windows and Spotify SMTC acceptance, the end-to-end lyrics-to-constellation journey on a real player, the Windows installer, long-session/60-minute performance and 1,000/5,000-entry library measurements, a full line-by-line audit of every module, contrast and screen-reader audits. See `docs/FINAL-RELEASE-REPORT-2.3.0.md`.

## 2.2.0 (partial release; Linux-verified only - NOT a full finalization)
### Fixed
- **Defect A - backup rotation.** The set-aside history is now five copies deep (was three). A new unreadable copy is written and read back from a staging key *before* any older copy is shifted, each shift is verified, and the oldest copy is dropped only after the new one is safe. If rotation fails, nothing is overwritten and saving stays paused. A copy stranded in staging by an interrupted rotation is still listed for recovery and is promoted on the next event.
- **Defect B - undo snapshot integrity.** A snapshot is stored only if it is a JSON array in which every entry is valid; unreadable text loaded at start-up can no longer become the undo state; a stale snapshot is removed instead of being left for Undo. Undo validates the snapshot again and refuses (leaving the current library untouched) if any entry is unreadable. `canUndo()` reflects validity.
- **Defect C - recovery granularity.** The recovery preview has a checkbox per recoverable entry, Select all / Select none and a live "N of M selected" count; the confirm button adds only the ticked entries. Still merge-only, still one Undo step. `mergeFrom(raw, selectedIds?)` can only narrow the set of addable entries.
### Changed
- Version 2.2.0 in package.json, lockfile, README, INSTALL.
- `release203.test.ts` "a fourth event drops only the oldest copy" asserted the Defect A behaviour; it now asserts the five-deep history. `recoveryUi210.test.ts` no longer pins the exact version (exact 2.2.0 is asserted in `release220.test.ts`).
- 18 new regression tests in `src/__tests__/release220.test.ts` (631 total).
### Not done / NOT verified
See `docs/FINAL-RELEASE-REPORT-2.2.0.md`. The lyrics, Spotify SMTC, constellation, UI, security, accessibility and performance phases of the 2.2.0 brief were not carried out; the recovery UI was not exercised in a rendered window; no Windows installer exists.

## 2.1.0 (partial release; NOT fully verified - no network, no Windows)
### Added
- **Library recovery interface.** `Library > Recover lyrics...` lists the unreadable copies NOCTURNE set aside (up to three), shows status, readable-entry count and titles, previews every entry (new / already present / unreadable / no room / identical lyrics exist), asks for confirmation, and reports exactly what was added. "Save a copy..." writes a clean NOCTURNE backup file of the readable entries so a copy can be kept beyond the three-slot rotation.
- **Damaged-copy salvage.** Library text cut off by a crash or full disk is no longer all-or-nothing: every complete entry before the damage is recovered (`salvageEntryObjects`).
- **Safe merge** (`LyricsLibrary.mergeFrom`): only adds entries whose id is absent; never overwrites; does not move a song association that already points at an existing entry; entries are rebuilt from known fields with bounded sizes; one all-or-nothing write = one Undo step (also available after recovering into an empty or previously corrupt library).
### Changed
- "Restore backup..." now previews and asks for confirmation (through the same recovery view) instead of merging immediately.
- Version 2.1.0 in package.json, lockfile, README, INSTALL. Version-pinning assertions in `escape205.test.ts` / `release204.test.ts` were relaxed to "any 2.x / same as package.json" (exact 2.1.0 asserted in `recoveryUi210.test.ts`); the source pattern for the Library escape layer in `escape205.test.ts` was updated to the new condition (`recovery === null && (...)`).
### Not done / NOT verified
See `docs/FINAL-RELEASE-REPORT-2.1.0.md`. The full test suite, typecheck of UI files, lint, build and Electron runtime were NOT run (packages could not be installed); the new UI has never been rendered; Windows, Spotify, installer, performance and accessibility work were not performed.

## 2.0.5 (partial release; Linux-verified only)
### Fixed
- **Escape closed the whole Library panel instead of the open step.** With a delete confirmation, a metadata edit form or the duplicate-resolution view open, Escape closed the entire Library and discarded the edit. New `src/services/escapeLayers.ts` + `src/hooks/useEscapeLayer.ts`: nested steps register a layer; `App.tsx` offers Escape to the layers first and acknowledges it to the main process (`notifyEscapeHandled`) so the 2.0.3 watchdog is cancelled. With no step open, behaviour is unchanged (panel closes, then app close). Details: docs/MASTER-AUDIT-2.0.5.md (NOC-205-01).
### Changed
- Version 2.0.5 in package.json, lockfile, README, INSTALL. The 2.0.4 hygiene test no longer pins the exact version number; `release` checks for 2.0.5 live in `src/__tests__/escape205.test.ts`.
### Not done (BLOCKED / not measured)
Windows + Spotify acceptance, Windows installer, performance measurement, contrast/screen-reader audit, in-app recovery UI for rotated library copies, UTF-16 lyrics import. See docs/FINAL-RELEASE-REPORT-2.0.5.md.

## 2.0.4 (partial release; Linux-verified only)
### Fixed / added
- Dialogs (Settings, Library, Import, Diagnostics) now take focus on open, keep Tab/Shift+Tab inside, and return focus to the opener on close (`src/hooks/useDialogFocus.ts`).
- New real-Electron checks: `scripts/smoke-escape.cjs` (real X11 key events via xdotool; fails against a 2.0.2 build, passes on 2.0.4) and `scripts/smoke-a11y.cjs`; npm scripts `smoke:electron|escape|a11y`.
- The four 2.0.3 smoke failures were an environment issue (no window manager): 31/31 with Openbox, no code change.
- 8 new tests (578 total).
### Not done (BLOCKED / not measured)
Windows + Spotify acceptance, Windows installer, performance, contrast/screen-reader audit, in-app recovery UI for rotated library copies. See docs/FINAL-RELEASE-REPORT-2.0.4.md.

## 2.0.3 (partial release; Linux-verified only)
### Fixed
- **Escape-key force-quit bug.** Main armed a 2.5 s force-quit timer on every Escape and never cancelled it, so closing Settings/Import/Library/Diagnostics with Escape killed the app. New `electron/escapeGuard.ts`; renderer now acknowledges panel-closing Escape over the new `nocturne:escape-handled` channel. Genuine close and hung-renderer force-quit still work. See docs/ESCAPE-KEY-FIX-2.0.3.md.
- **Library backup overwrite.** A second corruption event overwrote the earlier set-aside copy. Now up to 3 distinct copies are rotated (`...v1.corrupt`, `.corrupt.1`, `.corrupt.2`); if an older copy cannot be moved nothing is overwritten and saving is paused. See docs/LIBRARY-RECOVERY-2.0.3.md.
### Changed
- Version 2.0.3 everywhere user-facing (package, lockfile, README, INSTALL). Security test expectations updated deliberately: 15 IPC handlers, 5 preload sends, 17 bridge functions.
- 16 new tests (570 total, all passing). Historical reports left unchanged.
### Not done (BLOCKED or out of scope for this session)
- Windows SMTC/Spotify verification, Windows installer, performance measurement, full UI runtime and accessibility audit.

## 2.0.2 (partial stabilisation release)
- Fixed type error; library write-protection and rollback on failed saves; atomic backup/diagnostics export; stricter diagnostics path validation; 58 new tests (554 pass). See docs/FINAL-COMPLETION-REPORT-2.0.2.md. Windows acceptance BLOCKED.

## 2.0.1 - partial release (finish library management, measured diagnostics)

Scope: **partial**; the real toolchain, Windows and Spotify were unavailable. See `docs/TEST-REPORT-2.0.1.md`.

### Added
- Duplicate resolution: candidates = identical lyrics OR the same song; Review shows each entry's title, artist, format, timing, word count, source, import date and a preview, says where the lyrics first differ, lets you pick the one to keep, merges the removed entries' saved song associations, and can be cancelled. Nothing is removed until confirmed.
- Metadata editing (title, artist, album, duration): validated; lyrics text, kind, timing and associations untouched; refuses an edit that would collide with another song.
- One-step Undo for every library change (snapshot kept in `nocturne.lyricsLibrary.v1.prev`; unreadable snapshots are never applied).
- Measured diagnostics: real rendered-frame rate and worst frame gap (`src/engine/frameMeter.ts`, fed by the render loop), visible word count and dust-particle count from the engine; Refresh, Clear (restarts the frame measurement), Copy summary, Export redacted report (new validated IPC `nocturne:diagnostics-save`).
- Tests: `library201` (13), `frameMeter201` (8), extended `diagnostics20`.

### Changed
- Diagnostics no longer says particles/visible words are unavailable (2.0.0 was wrong: the engine has a dust system).
- Library list/overview parsing is memoised so typing in search does not re-parse every entry.
- Security test expectations: 14 IPC handlers, 10 preload invokes, 16 bridge functions (deliberate, not weakened).

### Not done
Everything needing the real toolchain, Windows or Spotify; installer; atomic file writes (the library is a single `localStorage` value, written in one call); event-driven SMTC; performance report; scorecard.

## 2.0.0 - partial release (library + diagnostics screens)

Scope: **partial**. Registry access, Windows and Spotify were unavailable. See `docs/TEST-REPORT-2.0.md`.

### Added
- Lyrics Library screen (Settings -> Manage library): overview, search, format/timing filters, entry preview with metadata, delete with confirmation, JSON backup/restore. `src/components/LibraryPanel.tsx`, `src/services/lyrics/libraryView.ts`.
- Library backup IPC (`nocturne:library-backup-open`, `nocturne:library-backup-save`): native dialogs in the main process, no renderer-supplied paths, strict validation (`electron/libraryBackup.ts`). Needed because renderer downloads are blocked.
- Diagnostics screen (Settings -> Diagnostics): media, clock, lyrics, constellation, providers; unmeasured values show "unavailable"; copy a redacted report (no track names, lyrics, paths or credentials). `src/components/DiagnosticsPanel.tsx`, `src/services/diagnosticsReport.ts`.
- Tests: `libraryView20` (9), `diagnostics20` (5), `libraryBackup20` (8).

### Changed
- Security test expectations: 13 IPC handlers (was 11), 9 preload invokes (was 7), 2 new bridge functions. Deliberate, not weakened.
- Settings text no longer says the library is "removed on uninstall" (untrue since 1.9.1).
- Version 1.9.2 -> 2.0.0.

### Not done
Frame-rate/particle probe, per-entry edit of metadata, duplicate-resolution UI (duplicates are only counted), event-driven SMTC, installer, everything needing a real toolchain or Windows.

## 1.9.2 - partial completion (library hardening)

Scope: this is a **partial** pass. Registry access was unavailable, so the real toolchain (`npm ci`, Vitest, full `tsc`, ESLint, Vite, Electron, electron-builder) was NOT run. See `docs/FINAL-COMPLETION-REPORT-1.9.2.md`.

### Added
- Lyrics library: unreadable stored data is now preserved under `nocturne.lyricsLibrary.v1.corrupt` instead of being silently overwritten by the next save; `recoveredFromCorruption` flag.
- Lyrics library: `search()`, `findDuplicate()`, `exportJson()` / `importJson()` (merge-only, never overwrites an existing entry, invalid entries skipped and counted). Logic only - **no UI is wired to these yet**.
- `src/__tests__/library192.test.ts` (11 tests).

### Changed
- Version 1.9.1 -> 1.9.2 (package.json, package-lock.json, version assertions in security.test.ts).

## 1.9.1 - Windows verification & stabilisation (partial; NOT verified on Windows)
### Honest status
Prepared on Linux with no npm registry access, no Windows and no Spotify. 441 automated tests pass under an offline Vitest-compatible runner (real Vitest, lint, full typecheck, build, audit, Electron smoke and packaging were not run). No installer was built. Not code-signed. See `docs/TEST-REPORT-1.9.1.md`.
### Fixed
- SMTC: the helper followed whichever session Windows called "current". It now reports all sessions and only Spotify (desktop or Store) is selected, in testable TypeScript (`selectSession`). **Behaviour change:** other players are no longer followed.
- Helper lifecycle: an `error` event could leave the old helper alive while a new one started (duplicate polling); a hung helper was never replaced; listeners were not detached. Now: dispose-before-restart, guarded launch/restart, 10 s watchdog (withdraws stale metadata), listener cleanup, helper stopped also on `before-quit`/`will-quit`.
- Helper: unsafe position extrapolation from a default `LastUpdatedTime` is bounded; the helper exits after 5 consecutive WinRT failures so a fresh one is started.
- Packaging: `deleteAppDataOnUninstall` is now `false` (the lyrics library is user data). Uninstall leaves the app-data folder.
- Docs: README, INSTALL and CHANGELOG corrected (SMTC integration, no Spotify API, lyrics source, timing quality, test status); removed advice to click through Windows warnings.
### Added
- `PlaybackClock.diagnostics()` and `MusicSession.getDiagnostics()` (optional, no UI).
- 48 tests: `windows191.test.ts` (34), `lyricsFixtures191.test.ts` (14, real `.lrc`/`.txt` files in `test-fixtures/lyrics`). Two existing assertions were updated deliberately (uninstall data policy; legacy single-session payload now needs a Spotify app id); version checks bumped.
- Docs: WINDOWS-VERIFICATION, PLAYBACK-TEST-RESULTS, INSTALLER-VERIFICATION, SECURITY-AUDIT, TEST-REPORT, MANUAL-TEST-PLAN, KNOWN-ISSUES (all 1.9.1); raw logs in `docs/test-logs-1.9.1/`.
### Not done
Everything needing Windows (see KNOWN-ISSUES-1.9.1.md): real SMTC/Spotify run, installer build/verification, frame-rate measurement, on-screen diagnostics, moving layout work off the main thread.

## 1.9.0 — Playback clock, stable constellation (partial; unverified on Windows)
### Added
- `PlaybackClock`: drift strategy (dead band 120 ms, slew <= 2 s, seek beyond), pause hold, track reset, duration clamp, invalid-report rejection, stale (5 s) and lost (20 s) detection.
- `MusicSession` now follows the clock (`syncQuality` in view state; "player position not updating" shown when stale); timeline `syncTo` takes a tolerance (0.35 s for the clock-smoothed feed; default unchanged).
- Deterministic per-scene layout in music mode (`setStableLayout`, `layoutSeedFor`); demo keeps its random reshuffle.
- Reduced-motion support in the canvas engine and component (with cleanup).
- 31 new tests (393 total).
### Not done / unverified
No Windows or Spotify testing; no installer; 60 FPS unmeasured on target hardware; no new visual effects beyond 1.8's existing emphasis/trail/ghost/dust rendering (parallax and extra glow work were not attempted); no UI redesign. Electron smoke under Xvfb: 27/31 (4 window-manager checks cannot pass there).

## 1.8.0 — Provider-ready release (online retrieval pending authorization)
### Honest status
No online provider is enabled. Adapters exist but are dormant until an operator supplies permission + credentials (`docs/PROVIDER-AUTHORIZATION-1.8.md`). Terms were **not re-verified** in this release (see that document). No Windows build/installer; Electron smoke ran under Xvfb only (27/31, 4 window-manager checks cannot pass there).
### Added
- Dormant **Musixmatch** (licensed plan + key) and **LRCLIB** adapters implementing the existing `RemoteLyricsProvider` contract.
- **Authorization gate** via environment (`NOCTURNE_<PROVIDER>_ENABLED`, `_AUTH_REF`, `_API_KEY`); provider `state` (disabled / permission-required / credentials-required) shown in Settings; secrets never cross IPC.
- Hardened HTTP layer: https + exact host, no redirects/credentials, size cap, strict JSON, in-flight de-duplication, request spacing, `Retry-After` handling.
- Free-tier Musixmatch preview text is refused rather than shown as full lyrics. Search hits never carry lyric text onward.
- 29 new tests (362 total).
### Changed
- Registry moved to `electron/lyrics/providers/index.ts`; version 1.8.0; smoke-test bridge whitelist updated for the 1.7 lyrics channels.
### Unchanged
Matching (live/remix rejection), LRC/Enhanced LRC/TXT timing labels, local library, caching rules, SMTC integration and all Electron security settings.

## 1.7.0 — Automatic lyrics discovery architecture (partial: no authorized online provider)
### Honest status
The discovery pipeline is built and tested end to end, but **no online lyrics provider is enabled**: none of the investigated services documents terms authorizing this use (`docs/LYRICS-PROVIDERS-1.7.md`). Lyrics still come from imported `.lrc`/`.txt` files, now reused automatically per song. Nothing was run on Windows; no installer was built.
### Added
- **Provider architecture:** priority, availability (not-configured / disabled / offline), per-provider timeout and abort, typed failures (unavailable, offline, timeout, rate-limited, unauthorized), per-provider `CachePolicy`.
- **Main-process lyrics service** (`electron/lyrics/`): strict IPC request validation, timeouts, cancel, cool-down after rate limits, global call budget, data minimisation (title/artist/album/duration only). Registry is empty in this build.
- **Discovery state machine:** IDLE · DETECTING_TRACK · SEARCHING_LYRICS · MATCH_REVIEW · LOADING_LYRICS · READY · NO_LYRICS · UNAVAILABLE · ERROR, with concise status text; duplicate-search guard; bounded automatic retry (honours Retry-After) and retry when the network returns.
- **Matching:** live / remix / acoustic / instrumental / demo versions are never auto-accepted for another version; confidence levels; non-strong provider matches always go to the user.
- **Provider-aware cache:** metadata and lyric text stored separately; text stored only if a provider's terms allow it; TTL; offline serving; clear.
- **Settings panel:** automatic-discovery switch, provider switches, local library list/delete, clear cache, manual import.
- **Local library:** re-importing a song replaces its entry (no duplicates); local lyrics are asked first.
- 91 new tests (333 total). Docs: provider/licensing assessment, architecture, security audit, test report, Windows verification, known limitations (all `*-1.7.md`).
### Fixed
- A provider that rejects on abort could turn a timeout into a generic error (service and resolver).
- Titles with "(Live)", "- Live", "(Remix)" were normalised to the studio title and could be auto-accepted.
### Changed
- Status wording: "No lyrics available" (was "No lyrics for this track"). Preload +4 whitelisted calls; main +4 validated IPC handlers; security tests pin the new surface.
### Not done
See `docs/KNOWN-LIMITATIONS-1.7.md`.

## 1.6.1 — Source recovery & stabilization
### Finding
The 1.6.0 archive supplied for this task **did contain** `electron/lyricsFile.ts` and `electron/media/windowsMediaProvider.ts` (non-empty, real implementations), plus all seven Phase 1.6 documents referenced by the README. Nothing had to be recreated; the compiled `dist-electron/main.js` resolves every import (`docs/test-logs/08-dist-electron-imports.log`). The 1.6.1 work is an audit and hardening pass.
### Fixed
- Lyrics import: control/bidi/zero-width characters stripped and line endings normalised (ZWJ/ZWNJ kept for Indic scripts); mostly-binary text rejected; extension checked before opening; single-handle bounded read.
- IPC: preload now whitelists media fields (it previously copied the object) and validates the lyrics-import response; the renderer validates it again with a strict parser.
- Stale lyrics: a media session with no title now clears the previous song's lyrics and restores the demo; the same song returning afterwards reloads its lyrics.
- Enhanced LRC: words before the first `<tag>` were silently dropped; an invalid `<tag>` discarded the following words. Both fixed.
### Added
- 21 tests (242 total), `scripts/smoke-import.cjs` (real Electron, 17 checks), `docs/RECOVERY-REPORT-1.6.1.md`, `docs/TEST-REPORT-1.6.1.md`, `docs/test-logs/`.
### Not done
No Windows testing of any kind; Windows media provider still unverified; no installer built. See `docs/KNOWN-LIMITATIONS-1.6.md`.

## 1.6.0 — Music awareness & authorized lyrics integration
### Added
- **Windows media metadata provider** (`electron/media/`): reads System Media Transport Controls (title, artist, album, status, position, duration,
  source app) through one small, fixed, read-only PowerShell helper (built-in WinRT; no native Node addon, no new dependency). Output is sanitised in
  the main process, again in the preload and again in the renderer. Helper crashes restart with backoff and then degrade to "unavailable".
  **Unverified on a real Windows machine** — see `docs/WINDOWS-VERIFICATION-1.6.md`.
- **Now Playing** readout (text only): title, artist, album, status, position/duration; exact placeholders "No media detected" and
  "Media information unavailable"; honest lyrics-timing label.
- **Track-change detection** (`MediaTracker`): one event per distinct track, pause/resume, repeat-restart, session loss (constellation preserved), rapid changes.
- **Lyrics provider architecture**: `LyricsSourceProvider` (with authorization + data-transmitted disclosure), `LocalLibraryProvider` (user-provided files),
  `LyricsResolver` (stale-response protection), `LyricsLibrary` (local storage only). No remote provider is shipped.
- **LRC parser** (multiple timestamps, metadata, `[offset:]`, enhanced `<mm:ss.xx>` word tags, malformed input, Unicode) and **plain-text** import.
- **Word timeline adapter**: segmentation (CJK aware, punctuation preserved), deterministic interpolation for line-timestamped LRC (labelled *estimated*),
  exact times when the file has word tags, unsynchronized mode for plain text (user-set pace), scene grouping for long songs.
- **Track matching**: normalised title/artist/album/duration scoring; never matches on title alone; ambiguous results are shown for the user to choose.
- **Lyrics import** (.lrc/.txt): native file dialog in the main process (renderer supplies no path), size/extension/UTF-8/binary validation, preview, editable song association.
- **Constellation music mode**: current word emphasised, trail fades, next words hinted faintly, scene-by-scene constellations, pause/resume/seek sync. Demo visuals unchanged.
- 88 new tests (221 total, up from 133).
### Changed
- Timeline engine gained `clear`, `seek`, `syncTo`, `freeRun` (+ scene `groups`, optional higher word cap for songs). Demo behaviour unchanged.
- Preload bridge: +3 calls (`getMediaState`, `onMediaState`, `importLyricsFile`); main: +2 validated IPC handlers; security tests updated to the new exact counts.
### Not done / limitations
See `docs/KNOWN-LIMITATIONS-1.6.md`.

## 1.5.0 — Desktop experience & playback control
### Added
- Custom title bar: **Minimize**, **Maximize / Restore** (icon, label and tooltip follow the real window state), **Close**.
  Only the empty top strip drags the window (double-click toggles maximize); all buttons are `no-drag`.
- Secure window IPC: `minimizeWindow`, `toggleMaximizeWindow`, `getWindowState`, `onWindowState` on the existing preload bridge; every
  main-process handler validates sender (own window, top frame, own page) and rejects payloads; state pushes are a validated `{ maximized: boolean }`.
- Playback bar: **Play / Pause / Resume**, **Restart**, progress bar, elapsed and total time (0:30 demo), Space key toggles. Accessible labels/tooltips.
- Idle experience: the app opens **ready, not playing** ("Press play to begin the demo"); a **DEMO** badge and "no music connected" caption make it
  impossible to mistake the demo for real playback. Completion shows a subtle **Completed** state with **Replay**; no auto-loop.
- Architecture for future music support (no implementation): `src/providers/` — `MediaSessionProvider`, `LyricsProvider` (with licence field), demo
  implementations; `PlaybackController` (demo playback engine) separate from the `ConstellationEngine`.
- ESLint (`npm run lint`), 41 new unit tests, real-Electron end-to-end smoke script (`scripts/smoke-electron.cjs`, 31 checks).
### Changed
- The window is now a normal resizable frameless window (min 720×480) that **launches maximized** instead of true full-screen.
- Window chrome sits outside the canvas (canvas is inset by the title bar / playback bar), so labels can never be hidden behind controls; the old
  top-right "reserved area" inside the canvas is now empty.
- Demo no longer starts by itself and no longer loops (the dev panel loop option was removed).
### Unchanged
- Constellation engine, layout rules, visual identity, security configuration and fuses, Electron 45.5, electron-builder 26.18, 0 npm advisories.

## 1.4.0 — Release candidate
Version/docs sync, minimatch advisory fix via overrides, fuse verification, Windows x64 NSIS installer build, Windows verification script.
## 1.3.0 — Constellation quality, security hardening. See docs/PHASE-1.3-REPORT.md.
