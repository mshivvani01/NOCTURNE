# Master audit 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

## Scope actually covered (read this first)
Read **line by line**: `electron/main.ts`, `electron/security.ts`, `electron/lyricsFile.ts`, `electron/libraryBackup.ts` (validation half), `electron/media/smtcScript.ts`, `electron/media/windowsMediaProvider.ts`, `electron/media/mediaProtocol.ts`, `src/services/media/mediaTracker.ts`, `src/engine/playbackClock.ts`, `src/services/musicSession.ts`, `src/hooks/useMusicSession.ts`, `src/services/lyrics/lrcParser.ts`, `src/services/lyrics/plainText.ts`, and the entry-normalisation part of `src/services/lyrics/lyricsLibrary.ts`. Probed with adversarial inputs (BOM, UTF-16, invalid UTF-8, extension, odd timestamps, bidi characters).

**Not read line by line in this pass** (covered only by the existing tests, lint, typecheck and smoke suites): `electron/preload.ts`, `lyricsService`/remote providers, the constellation engine and animation engine, all React components except the recovery/library focus code audited in 2.3.0, `trackMatcher`, `lyricsResolver`, `settings`, CSS. Unused-dependency analysis, memory/listener-leak profiling and a dead-code sweep were **not** done. The brief asked for a complete audit; this is not one.

`grep -rnE "TODO|FIXME|XXX|HACK" src electron scripts` returned nothing.

## Defect register
| ID | Severity | File | Root cause | Fix | Regression test | Verification |
|---|---|---|---|---|---|---|
| NOC-300-01 | High (session recovery; the brief's "session recovery" requirement) | electron/media/windowsMediaProvider.ts, electron/main.ts | After the 5-entry backoff list was used up the provider published `unavailable` and never launched the helper again, so a transient PowerShell/WinRT failure (blocked, not ready after login or sleep) disabled Spotify detection until NOCTURNE was restarted. | New option `exhaustedRetryMs`; main.ts passes 60 s. The helper is relaunched every 60 s while the state stays `unavailable`; never faster; `stop()` cancels it. The class default stays "give up" so the 1.9.1 test that asserts it is unchanged. | release300.test.ts "keeps retrying slowly" (fake spawn/timers: delays `[10, 60000, 60000, 60000]`, recovers to a real session) | Vitest pass. **Not verified against a real PowerShell/WinRT failure.** |
| NOC-300-02 | Medium (wrong timing) | src/services/lyrics/lrcParser.ts | The timestamp regex tried an optional hours group first, so the documented `[mm:ss:xx]` form was read as h:mm:ss: `[01:23:45]` = 5025 s and `[00:12:50]` = 770 s. Same for enhanced `<mm:ss:xx>`. Confirmed with a probe before the fix. | Three-part colon stamps are mm:ss:xx (hundredths). Hours require a dot fraction (`[1:02:03.5]`). Invalid seconds in either form are rejected. | release300.test.ts (4 tests) | Vitest pass |
| NOC-300-03 | Medium (display spoofing; Low impact in practice) | src/services/lyrics/lrcParser.ts, plainText.ts, lyricsLibrary.ts | Bidi override/isolate, LRM/RLM, zero-width space, BOM and C1 controls were stripped only on **file import** (`sanitizeLyricsText`). Text restored from a backup JSON, or metadata typed in the UI, kept them, so a crafted backup could render reversed or invisible text in the constellation. | The same character set is stripped in the LRC and TXT parsers and in library metadata cleaning. ZWJ/ZWNJ are kept (needed for Indic/Persian/emoji). | release300.test.ts "display-spoofing characters" | Vitest pass |
| NOC-300-04 | Info (test hygiene) | release204/220/230, escape205, recoveryUi210 tests | Tests pinned the package version to 2.x (precedent: earlier releases loosened them the same way when the version moved). | Pins widened to 2.x/3.x; the exact 3.0.0 is asserted in release300.test.ts, including lockfile agreement. No behavioural assertion changed. | release300.test.ts | Vitest pass |

Not defects, environment: the four smoke suites need `playwright`, a window manager and `xdotool`; once installed they pass with no code or test change.

## Observations, not changed
- `MAX_ENTRIES` is 200 (`lyricsLibrary.ts`), so the brief's large-library sizes cannot exist by design.
- `isAllowedRequestUrl` allows any `file:` URL; the strict CSP and the navigation guards limit what a page can load, so this was left as is.
- Electron fuse `EnableEmbeddedAsarIntegrityValidation` is still **off**: it was shown not to be enforced on Linux (Phase 1.3) and has not been tested on Windows. Enabling an untestable fuse was refused again. Opt-in: `npm run dist:hardened`.
- A same-song seek back to 0:00 while playing is treated as "track restarted" by `MediaTracker` (position was >= 8 s, lands <= 3 s) and reloads the lyrics. This is intentional for repeat/replay; it cannot be distinguished from a manual seek to the start.
