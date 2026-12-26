# Library recovery acceptance 2.3.0

## Rendered UI (real Electron under Xvfb + Openbox; `npm run smoke:recovery`, 24/24 after fixes)
Seeded a library cut off mid-entry, restarted the renderer, then drove the real UI: library notice shown; Recover enabled; copy list reports "2 readable entries"; preview says the copy is damaged; one named checkbox per addable entry (all ticked, names like "Restore Song a by Artist"); focus lands in the preview step; Tab and Shift+Tab x25 stay in the dialog; Escape steps preview -> list -> library without adding anything (cancel path); focus returns to "Recover lyrics…"; Select none disables confirm ("Select entries to add"); Select all; untick one -> "1 of 2 selected" -> "Add 1 entry"; result announced with role=status incl. "You can undo this"; only the ticked entry is in the library; Undo removes it; the set-aside copy is still stored afterwards.
Before the fixes this test failed on Tab containment (NOC-230-01); focus loss (NOC-230-02) was found in the debug run.

## Service level (real Vitest, existing + 2.2.0 tests; storage is an in-memory stand-in, not a real quota-limited disk)
Five-slot rotation with verify-before-shift, stranded-staging promotion, write-protect on failure, snapshot validation on store and on undo, truncated-JSON salvage, per-entry selection, merge-only, duplicate flagging, association preservation, quota-failure paths.

## NOT verified
- Failed-recovery message in the rendered UI (a storage failure was not induced in the real app).
- Export ("Save a copy…", "Save backup…") and import ("Restore backup…") through the native dialogs; only their service/IPC validation is unit-tested.
- Real localStorage quota behaviour; interrupted writes at the OS level.
- Duplicate-identical-lyrics warning in the rendered preview; the 100-row display cap with a large copy.
- Windows.

Requirement status: 1-4 (backup never overwritten first, healthy library not replaced, invalid undo rejected, failed recovery keeps library) are covered by service tests; 5-7 by service tests plus the rendered happy path.
