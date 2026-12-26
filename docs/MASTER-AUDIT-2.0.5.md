# NOCTURNE 2.0.5 — Audit log (partial)

**Scope honesty.** This was a partial pass on Linux. It is *not* the full multidisciplinary audit the 2.0.5 brief describes.

**Read in full this session:** `electron/media/smtcScript.ts`, `windowsMediaProvider.ts`, `mediaProtocol.ts`, `electron/escapeGuard.ts`, `lyricsFile.ts`, `libraryBackup.ts`, `atomicWrite.ts`, `src/services/media/mediaTracker.ts`, `src/App.tsx`, `src/hooks/useMusicSession.ts`, `useDialogFocus.ts`, and the state/confirmation sections of `LibraryPanel.tsx`. A repo-wide grep for TODO/FIXME/HACK found none (only the word "placeholder" in original demo content and input placeholders).
**Not read / not audited:** `electron/main.ts`, `preload.ts`, `security.ts`, the constellation/positioning engine internals, `lyricsLibrary.ts`, settings/diagnostics services, CSS contrast, most components. No findings should be inferred for these.

| ID | Severity | File | Root cause | Correction | Regression test | Verification |
|---|---|---|---|---|---|---|
| NOC-205-01 | Medium | `src/App.tsx`, `src/components/LibraryPanel.tsx` | Escape handler only knew whole panels. With a delete confirmation, metadata edit form or duplicate-resolution view open, Escape closed the entire Library and discarded the edit. | New `escapeLayers.ts` stack + `useEscapeLayer` hook. Nested steps register a layer; App offers Escape to layers first and calls `notifyEscapeHandled()` so the main-process watchdog is cancelled. No step open → old behaviour. | `src/__tests__/escape205.test.ts` (6 tests: stack order, fall-through, double-remove, watchdog cancel, App/Library wiring) | Vitest passes (586/586). **Wiring is verified by unit/source tests only. It was NOT exercised in a real Electron window** (Electron binary not installed here). |
| NOC-205-02 | Low | `electron/lyricsFile.ts` | UTF-16 files (Notepad "Unicode") are rejected with a clear "save as UTF-8" message rather than decoded. | **Not changed.** Helpful error exists; supporting UTF-16 is a feature decision. | n/a | Existing tests cover the rejection. Listed in known issues. |
| NOC-205-03 | Info | `smtcScript.ts` | Position is extrapolated in the helper (from `LastUpdatedTime`) and again in the renderer (from `receivedAt`). Reading the code, the two anchors do not stack (helper polls every 1 s and the renderer re-anchors on each state). | **Not changed.** | existing `media.test.ts` / `playback*.test.ts` | **Unverified on real Windows + Spotify.** |

## Test expectation changes (deliberate, not to hide failures)
- `release204.test.ts`: version assertion relaxed from exactly `2.0.4` to `2.0.x`; exact `2.0.5` now asserted in `escape205.test.ts`.
- `release203.test.ts`: count of `notifyEscapeHandled()` call sites in `App.tsx` 4 → 5, because the new nested-step path is a fifth path that swallows Escape and must acknowledge it.
