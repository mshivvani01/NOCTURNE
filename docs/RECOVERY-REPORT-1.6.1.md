# Recovery report — NOCTURNE 1.6.1

## Headline finding
The task brief said `electron/lyricsFile.ts` and `electron/media/windowsMediaProvider.ts` were **missing** from the 1.6.0 ZIP. In the archive that was supplied they are **present and non-empty**
(2.4 KB and 5.6 KB), contain real implementations (not placeholders), and the compiled `dist-electron/main.js` resolves every import (`docs/test-logs/08-dist-electron-imports.log`).
All seven Phase 1.6 documents referenced by the README were also present. **No file had to be recreated**, so none was. If a different copy of 1.6.0 lacked them, that copy was not what this report covers.
1.6.1 is therefore an audit-and-harden release.

## Files restored
None (nothing was missing).

## Files modified
| File | Change |
|---|---|
| `electron/lyricsFile.ts` | control/bidi/zero-width stripping, line-ending normalisation, mostly-binary rejection, `parseLyricsImportResponse` strict validator |
| `electron/main.ts` | extension check before open; single handle `fstat` + bounded read; same validation |
| `electron/preload.ts` | real media field whitelist; lyrics-import response validation |
| `src/components/LyricsImportPanel.tsx` | uses the strict response parser |
| `src/services/media/mediaTracker.ts` | a title-less session forgets the last track key |
| `src/services/musicSession.ts` | title-less session clears stale lyrics, cancels pending resolves, restores demo |
| `src/services/lyrics/lrcParser.ts` | enhanced LRC: leading words kept; invalid word tag no longer drops later words |
| `src/__tests__/security.test.ts` | version 1.6.1; preload regex for the validated import call |
| `package.json`, `package-lock.json` | version 1.6.1 (no dependency changes) |
| `README.md`, `INSTALL.md`, `CHANGELOG.md`, `docs/*-1.6.md` | 1.6.1 status, corrections, Windows status table |

## Files added
`src/__tests__/recovery161.test.ts` (21 tests), `scripts/smoke-import.cjs`, `docs/TEST-REPORT-1.6.1.md`, `docs/RECOVERY-REPORT-1.6.1.md`, `docs/test-logs/*`.

## Reviewed and left unchanged (working as intended)
Windows provider lifecycle (fixed PowerShell path, `shell:false`, encoded constant script, backoff, kill on stop, unsupported-platform and failure -> explicit `unavailable`); wire sanitising;
MediaTracker dedupe/repeat/pause/resume; LyricsResolver stale tokens; track matcher (never auto-matches on title alone or on differing artists); timeline builder (word-exact vs line-estimated vs
unsynchronized labelling; monotonic times); pause/resume following the media position; window and security configuration (`contextIsolation`, `sandbox`, `nodeIntegration:false` untouched).

## Features genuinely implemented (as code, tested to the extent stated in TEST-REPORT-1.6.1)
Windows SMTC provider via PowerShell/WinRT (title, artist, album, status, position, duration, source app, session-gone, restart/backoff, kill on stop, unsupported-platform state) — **logic tested with a fake process only; the real helper is unverified**.
Secure `.lrc`/`.txt` import. Strict IPC validation at three layers. LRC / enhanced LRC / plain-text parsing and timeline building. Track matching and stale-response protection. Local lyrics library. Demo unaffected.

## Not implemented / not verified
Remote lyrics provider (deliberately none; licensing). Everything Windows-specific (see TEST-REPORT-1.6.1 "Not run" and WINDOWS-VERIFICATION-1.6). No 1.6.1 installer.

## Build status
Typecheck, lint, 242 tests, build and prod audit all exit 0 on Linux. Real-Electron smoke: 31/31 and 17/17 on Linux/Xvfb.
