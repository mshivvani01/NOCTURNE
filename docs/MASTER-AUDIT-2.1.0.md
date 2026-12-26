# NOCTURNE 2.1.0 — Master audit (partial)

**Scope honesty.** The 2.1.0 brief asks for a 12-phase finalisation. This session had **no network** (npm registry unreachable, so `npm ci` produced empty package folders), **no Windows**, **no Spotify**, and no Electron binary. Only **Phase 2 (library recovery)** was actually worked. Every other phase is listed below as NOT PERFORMED, not as passed.

## What was read this session
`electron/libraryBackup.ts`, `electron/atomicWrite.ts`, `src/services/lyrics/lyricsLibrary.ts`, `src/components/LibraryPanel.tsx`, `src/types/lyrics.ts`, `src/services/escapeLayers.ts`, `src/hooks/useEscapeLayer.ts`, the library/recovery/backup tests, and the 2.0.5 audit. **Not read in this session:** `electron/main.ts`, `preload.ts`, `security.ts`, the SMTC/PowerShell helper, the lyrics parsers, the constellation/positioning engine, settings/diagnostics, CSS contrast, other components. No finding should be inferred for those.

## Phase status
| Phase | Status |
|---|---|
| 1 Full audit | **PARTIAL** — library/recovery area only (see DEFECT-REGISTER-2.1.0.md) |
| 2 Library | **PARTIAL** — recovery interface, preview, validation, confirmation, result reporting, salvage, safe merge, one-step undo implemented and unit-tested. Import/search/filter/sort/edit/duplicates/delete/export existed in 2.0.x and were not re-audited beyond the code read. |
| 3 Lyrics engine | NOT PERFORMED |
| 4 Spotify / SMTC | NOT PERFORMED (BLOCKED: needs Windows + Spotify Desktop) |
| 5 Constellation | NOT PERFORMED |
| 6 Desktop UI | NOT PERFORMED beyond the Library recovery screens (which have never been rendered) |
| 7 Security / accessibility | NOT PERFORMED |
| 8 Performance | NOT PERFORMED (no measurements exist; none are claimed) |
| 9 Automated testing | **PARTIAL** — see FINAL-TEST-REPORT-2.1.0.md |
| 10 Windows release | **BLOCKED** — no installer exists |
| 11 Documentation | PARTIAL — version bump + the reports in this folder |
| 12 Deliverables | Source ZIP only |
