# Lyrics library (2.0.1)
Storage: renderer Local Storage `nocturne.lyricsLibrary.v1` (max 200 entries / 1.5 M chars), plus `.prev` (one-step undo snapshot) and `.corrupt` (unreadable data set aside). Kept on upgrade/uninstall; on this computer only.
- **Duplicates:** an entry is a candidate when its lyrics are identical (same format) or it is the same song (normalised title/artist/album). Review shows both/all entries with metadata, timing, word count, source ("imported by you"), import date, preview and the first differing line. Choose one to keep; others are removed and their saved song associations move to it. Cancel changes nothing. Undo restores.
- **Metadata edit:** title (required), artist, album, duration (1 s-24 h or blank). Control characters stripped, 200-char limit, refuses a change that makes it the same song as another entry. Lyrics text, kind, timing and associations are never touched.
- **Undo:** restores the state before the last change; pressing it again redoes. Unreadable snapshots are never applied.
- **Backup/restore:** merge-only; existing ids, invalid entries and overflow are skipped and counted; a failed or invalid file changes nothing. Backups hold only user-imported lyrics.
Limits: editing the lyrics text itself is not supported (re-import); no per-entry export; no merge of two different lyrics texts (you keep one).
