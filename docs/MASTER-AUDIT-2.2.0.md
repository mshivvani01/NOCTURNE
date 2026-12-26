# Master audit 2.2.0 (targeted, NOT the full audit the brief asked for)

Scope actually audited: the library / recovery path (`src/services/lyrics/lyricsLibrary.ts`, `src/components/LibraryRecovery.tsx`, `electron/libraryBackup.ts` read-through). The rest of the codebase was **not** audited line by line. Baseline measured first: 2.1.0 source, `npm ci`, typecheck, ESLint and real Vitest were all clean (613 tests).

## Defect register
| ID | Severity | Files | Root cause | Fix | Regression test | Verification |
|---|---|---|---|---|---|---|
| NOC-220-A | High | lyricsLibrary.ts | Rotation shifted older copies down (overwriting the oldest) before the new copy was stored; only 3 slots | 5 slots; new copy staged + read back first; each shift verified; oldest dropped last; stranded staging copy listed and promoted | release220 "Defect A" (5 tests); release203 updated | Vitest pass |
| NOC-220-B1 | High | lyricsLibrary.ts | `load()` set the undo snapshot to raw text even when unreadable/partly invalid, then `save()` stored it as the undo state | Snapshot kept only if `isValidSnapshot` (every entry valid); otherwise stale snapshot removed | release220 "Defect B" | Vitest pass |
| NOC-220-B2 | High | lyricsLibrary.ts | `undoLastChange()` silently dropped invalid entries and applied the rest | Strict re-validation before restore; refuses and keeps current library | release220 "Defect B" | Vitest pass |
| NOC-220-C | Medium | lyricsLibrary.ts, LibraryRecovery.tsx | All-or-nothing recovery | `mergeFrom(raw, selectedIds?)`, per-entry checkboxes, select all/none | release220 "Defect C" + wiring test | Vitest pass (logic); UI NOT rendered |
| NOC-220-D | Low | LibraryRecovery.tsx | Copy said "three most recent copies" | Updated to five | n/a | n/a |

## Not audited
Electron main/preload/IPC, lyrics parsers, SMTC PowerShell, constellation engine, other components, packaging, accessibility, performance. No critical/high defects were *searched for* there beyond what the existing 613 tests, lint and typecheck cover.
