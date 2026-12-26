# Lyrics engine verification 3.0.0

Environment: Linux x86_64 (kernel 6.18, VM), Node v22.23.5, npm 10.9.9, Electron 45.5.0, Vitest 4.1.12, Xvfb + Openbox + xdotool. **Not Windows.** No Spotify Desktop. Date: 2026-11-28.

## Verified this release (real Vitest + direct probes)
- **Import validation** (`electron/lyricsFile.ts`): `.lrc`/`.txt` only (case-insensitive), empty file, > 256 KB, UTF-16 (BOM) -> clear message, NUL bytes -> "binary", invalid UTF-8 -> clear message, UTF-8 BOM accepted and stripped, control-character-heavy files refused. Probed directly; none crash.
- **LRC parsing**: standard `[mm:ss.xx]`, `[mm:ss]`, `[mm:ss:xx]` (fixed, NOC-300-02), `[h:mm:ss.xx]`, multiple stamps per line, metadata tags, `[offset:]` (+/-60 s), enhanced `<mm:ss.xx>` word tags, duplicate timestamps kept in stable order, malformed stamps counted as warnings, 4000-line and 500-char caps with warnings.
- **TXT**: 2000-line cap, blank-line stanza handling, warns when text contains `[mm:ss]` stamps.
- **Sanitising**: bidi/zero-width/C1 characters removed on every path (NOC-300-03).
- **Timing honesty** (existing behaviour, re-read): enhanced LRC uses the file's word times; line-timed LRC produces word times that are labelled *estimated*; TXT is *unsynchronized*. `MusicSession.applySync` free-runs unsynchronized lyrics on play/pause only and never claims a position for them.
- Matching, library, duplicates, backup rotation: existing suites (matching, library, libraryView, libraryBackup, recovery) pass; see LIBRARY-ACCEPTANCE-3.0.0.md.

## Not verified
- `trackMatcher.ts` and `lyricsResolver.ts` were not re-read line by line; they were exercised by existing tests only.
- Online providers: two adapters (Musixmatch, LRCLIB) are compiled in but dormant unless an operator sets environment switches and an authorization reference; they are off in a stock install. Nothing was enabled and no terms/credentials were verified, as the brief requires.
- Real lyric files in the wild beyond the four fixtures in `test-fixtures/lyrics`.

## Behaviour change to know about
`[01:23:45]` now means 1 min 23.45 s (it was 1 h 23 min 45 s). A file that really uses hours must write a fraction, `[1:23:45.00]`.
