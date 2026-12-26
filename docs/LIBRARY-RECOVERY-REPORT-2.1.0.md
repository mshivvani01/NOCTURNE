# NOCTURNE 2.1.0 — Library recovery report

## What users can now do
`Library → Recover lyrics…` (enabled only when a set-aside copy exists):
1. **Inspect** each preserved copy: newest/older, status (readable / partly damaged / nothing readable), readable-entry count, size, first five titles.
2. **Preview** every entry: *Will be added*, *Already in your library (kept as is)*, *Unreadable*, *No room (200-entry limit)*, plus a flag when identical lyrics already exist.
3. **Confirm** with an explicit button that states how many entries will be added. Escape steps back and never applies anything.
4. **Result** is announced (`role=status`/`alert`): added / already present / unreadable / no room / song associations left with existing entries / identical-lyrics warnings / Undo available.
5. **Save a copy…** writes a clean NOCTURNE backup file (valid entries only) via the existing save dialog.
"Restore backup…" (from a file) now goes through the same preview + confirm view.

## Guarantees (enforced in `LyricsLibrary.mergeFrom`, covered by unit tests)
- The current library is **never replaced**; entries whose id exists are never overwritten.
- Existing song associations are **not moved**.
- One all-or-nothing write; on failure the library is unchanged and an error is shown. One Undo step restores the previous library, including when the library was empty or had been corrupt.
- Set-aside copies are **never consumed or deleted** by recovery.
- Refused while saving is write-protected.
- Hostile/oversized fields are bounded and unknown fields dropped.

## Evidence (honest)
- 21 recovery tests + 6 UI-wiring tests (source-text assertions) pass under a **local Vitest stand-in** (`node:test` + `tsx`), not real Vitest.
- 11 + 13 existing library tests (`library192`, `library201`) pass under the same stand-in.
- `lyricsLibrary.ts` type-checks with `tsc --strict --noUnusedLocals`.
- `LibraryRecovery.tsx` and `LibraryPanel.tsx` were only **syntax-checked** (esbuild). They were **not type-checked** (React types not installed) and **never rendered**. Layout, focus order, contrast and the `hidden` wrapper behaviour are unverified.

## Limitations
- Salvage reads complete top-level entry objects; entries damaged mid-object are lost from the salvage (they remain in the raw preserved copy).
- Only three copies are kept; the 4th corruption event drops the oldest (NOC-210-07).
- No per-entry selection: confirming adds every addable entry.
- No UI to delete a set-aside copy (deliberate: nothing is discarded).
- Not tested with a real Electron `localStorage` or real disk-full conditions.
