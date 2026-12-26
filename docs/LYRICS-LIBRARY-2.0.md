# Lyrics library (2.0.0)

Stored in the renderer's Local Storage (key `nocturne.lyricsLibrary.v1`), on this computer only, up to 200 entries / 1.5 M characters. Kept on upgrade and uninstall.

**Screen** (Settings -> Manage library): totals (entries, distinct songs, unparsable entries, sets of identical lyrics), recently added, search (title/artist/album), format filter (LRC/Text), timing filter (word-exact / line-synced / mixed / not synchronised / invalid), preview of the first 12 lines with metadata, delete with confirmation, import.
**Timing quality** is re-derived from the stored text on display, so it cannot drift from what the timeline will do. "Source" is always "imported by you" (online lyrics are never stored in the library).
**Replace / re-import:** importing a file with the same title+artist+album updates the existing entry (existing 1.9 behaviour); the button opens the import flow.
**Corruption:** unreadable data is copied to `nocturne.lyricsLibrary.v1.corrupt` before anything is saved.
**Backup/restore:** JSON file via native dialogs (main process). Restore merges: entries whose id already exists, invalid entries, and entries that do not fit are skipped and counted; nothing is overwritten. The backup holds only user-imported lyrics.
**Not implemented:** editing metadata in place, a duplicate-resolution dialog (duplicates are reported, not merged), export of a single entry.
