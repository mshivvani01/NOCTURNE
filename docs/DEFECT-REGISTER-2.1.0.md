# NOCTURNE 2.1.0 — Defect register (library / recovery area only)

Found by **reading code**; none were observed in a running app. Severity is my judgement.

| ID | Sev | Where | Root cause | Status | Regression test |
|---|---|---|---|---|---|
| NOC-210-01 | High | LibraryPanel | Unreadable library data is preserved in up to 3 rotated copies, but **no screen lets the user look at or recover them**. The panel only says the data was "set aside". | **Fixed** — `LibraryRecovery.tsx`, `LyricsLibrary.inspectBackups/previewRecovery/mergeFrom` | `recovery210.test.ts`, `recoveryUi210.test.ts` |
| NOC-210-02 | Medium | LibraryPanel `restore()` | "Restore backup…" merged a chosen file **immediately**, with no preview or confirmation. | **Fixed** — now opens the preview/confirm view | `recoveryUi210.test.ts` |
| NOC-210-03 | Medium | `lyricsLibrary.ts` `load()` | Text cut off by a crash/full disk fails `JSON.parse`, so the **whole** library looks empty even if most entries are intact. | **Fixed (recoverable)** — `salvageEntryObjects` recovers complete entries from the set-aside copy; the live view is still empty until the user confirms recovery | `recovery210.test.ts` |
| NOC-210-04 | Medium | `importJson` → `associate` | Importing a backup **moves** a track association away from an existing entry onto the imported one. | **Fixed in the new path only** (`mergeFrom` leaves existing associations alone). **`importJson` itself is unchanged** (2.0.x tests pin its behaviour) and is no longer called by the UI. | `recovery210.test.ts` |
| NOC-210-05 | Medium | `importJson` | One write per entry, so one Undo reverts only the last entry; a quota error mid-way leaves a partial import. | **Fixed in the new path** (one all-or-nothing write = one Undo). `importJson` unchanged. | `recovery210.test.ts` |
| NOC-210-06 | Low | `importJson` / `isEntry` | Imported entries are accepted with unbounded ids, meta strings, track-key lists and unknown fields. | **Fixed in the new path** (`normalizeCandidate`). `importJson` unchanged. | `recovery210.test.ts` |
| NOC-210-07 | Low | `backupCorrupt` | A 4th corruption event silently drops the oldest set-aside copy (pinned by a 2.0.3 test). | **Mitigated, not fixed** — "Save a copy…" writes a clean file so the user can keep one. | `recovery210.test.ts` (export) |
| NOC-210-08 | Low | `save()` after a corruption event | The undo snapshot taken by the first normal write is the *unreadable text*, so Undo shows as available but cannot work. | **Open** for ordinary edits (`put/remove/...`). Fixed only for recovery (`mergeFrom` snapshots the visible library). | none |
| NOC-210-09 | Info | Recovery behaviour | Recovering from an older copy can re-add an entry the user deleted since. The preview lists it as "Will be added"; Undo reverses it. | By design; documented. | n/a |
| NOC-210-10 | Info | My own edit | A blanket find/replace of the version string briefly changed the `get-caller-file` dependency in `package-lock.json`. Caught and reverted; lockfile diff vs 2.0.5 is exactly the two project-version lines. | Fixed | `recoveryUi210.test.ts` (version check) |

## Test expectation changes (deliberate)
- `escape205.test.ts`: exact-version assertions → "any 2.x, lock equals package"; docs check uses the package version; the source pattern for the Library escape layer now expects `recovery === null && (…)`.
- `release204.test.ts`: version pattern `2.0.x` → `2.x`.
No assertion about behaviour was weakened.
