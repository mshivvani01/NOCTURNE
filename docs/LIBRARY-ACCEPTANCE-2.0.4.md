# Library acceptance (automated tests only)
Covered by Vitest (all passing in the 578-test run): normal load; corrupted primary data; three-slot rotation, repeated corruption, duplicate corrupt data, failed rotation overwriting nothing (`release203.test.ts`); quota failure and write-protection, interrupted/atomic writes, undo (`stabilization202`, `library201`, `library192`); backup export/import validation (`libraryBackup20`).
Not re-tested in a real window in 2.0.4: backup export/import through the native dialogs, merge-only restore via the UI.

## In-app recovery interface for rotated copies?
**Recommended, not implemented.** Today a user whose library was reset by corruption sees a notice, but the three preserved copies (`nocturne.lyricsLibrary.v1.corrupt`, `.corrupt.1`, `.corrupt.2`) are only reachable through DevTools-level storage access. A minimal "Recover from set-aside copy" action (parse, validate, merge-only, undoable) would close the gap. I did not build it here because it adds new user-facing restore logic that I could not exercise on real data this session. No valid user data is discarded by the current code.
