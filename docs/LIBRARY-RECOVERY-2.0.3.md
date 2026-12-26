# Library recovery and backup rotation (2.0.3)

## Defect
In 2.0.2 a second corrupted-data event wrote over `nocturne.lyricsLibrary.v1.corrupt`, losing the first set-aside copy.

## Behaviour now (`src/services/lyrics/lyricsLibrary.ts`)
- Newest unreadable copy: `nocturne.lyricsLibrary.v1.corrupt`; older: `.corrupt.1`, `.corrupt.2` (`LIBRARY_BACKUP_SLOTS = 3`). `listBackups()` returns them newest first.
- Identical bytes already preserved are not stored again (so older distinct copies are not pushed out).
- Older copies are shifted down before the new one is written. On quota failure the undo snapshot is freed and one retry is made; if still impossible nothing is overwritten and the library is write-protected (the unreadable data stays in place; existing 2.0.2 behaviour).
- Valid libraries and normal upgrades are untouched.

## Tests (release203.test.ts)
Three consecutive corruptions keep all three; duplicate bytes; fourth event drops only the oldest; failed rotation overwrites nothing; valid library unaffected. Existing 2.0.2 recovery tests still pass.

## Limits
Backups are renderer localStorage copies of raw text and are not schema-validated (they are unreadable by definition). There is no UI to browse or restore the rotated copies yet; the manual JSON backup/restore from 2.0.0 is unchanged. Not tested with very large libraries or interrupted writes beyond the existing 2.0.2 atomic-write tests.
