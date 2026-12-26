# Library recovery report 2.2.0

## What changed
- **A. Rotation:** 5-deep history; new copy staged and verified before older copies shift; failed rotation leaves history intact and pauses saving.
- **B. Undo:** snapshots validated before storing and before restoring; unreadable data can never be restored; failure keeps the current library.
- **C. Granularity:** per-entry checkboxes, Select all / Select none, live count, merge-only preserved (one Undo step).

## Verified (real Vitest, Linux)
`src/__tests__/release220.test.ts`: 18 tests covering the above, plus the 2.0.1-2.1.0 recovery tests still passing (631 total).

## Defect D - rendered interface: NOT VERIFIED
The recovery UI was only checked at source level (and compiles, lints and builds). It was **not** rendered, so opening/closing, keyboard navigation, focus, preview, duplicate handling, confirmation, cancellation, success/failure and undo are **unverified in a real window**. Note the new checkboxes have accessible names but their tab order and focus behaviour have not been tested.

## Remaining
Export / backup-import paths were not re-tested beyond the existing suite. Rendered-UI tests and Windows checks are outstanding.
