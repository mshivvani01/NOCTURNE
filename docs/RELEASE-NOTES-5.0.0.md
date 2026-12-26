# NOCTURNE 5.0.0 Release Notes

Release Date: 2026-12-14  
Version: `5.0.0` (upgraded from `4.1.0`)

## Defect Fixes

- **Defect A — Unfiltered English Document Bypass**: Fixed `detectLyricsLanguage` and `enforceEnglishPolicy` so ambiguous or suppressed lines are always stripped from `filteredText` even when the overall song classification is `'english'`.
- **Defect B — English Words Colliding with Foreign Markers**: Moved legitimate English words (`dare`, `sore`, `mere`, `grand`, `hum`, `sin`, `era`, `encore`, `per`, `bam`, `van`, `koi`, `hindi`, `ima`, `nee`, `sim`, `belle`, `beau`, and related tokens) out of `STRONG_FOREIGN_LATIN_MARKERS` into `CONTEXTUAL_FOREIGN_LATIN_MARKERS` and `ENGLISH_WORDS`, requiring corroborating foreign context before treating them as non-English.
- **Defect C — Minority Foreign-Language Leakage**: Hardened section- and line-level filtering to suppress isolated Tamil, Spanish, Hindi, Korean, Japanese, and Romanized non-English lines inside predominantly English tracks while preserving timestamps.
- **Defect D — Centralized Validation Boundary**: Routed live provider responses, local/cached entries, library entries, and imported LRC/Enhanced LRC/TXT files through `enforceEnglishPolicy()`.
- **Active Session Demo Fallback Removed**: `MusicSession` (`clearForActiveSession`) and `App.tsx` no longer fall back to demo lyrics while Spotify/SMTC is active.

## Release Artifacts

- `release/NOCTURNE-Setup-5.0.0.exe` (121,991,576 bytes)
- `release/NOCTURNE-5.0.0-Portable.exe` (110,538,855 bytes)
- Unsigned Windows x64 binaries; real Windows 10/11 + Spotify Desktop acceptance remains externally pending.
