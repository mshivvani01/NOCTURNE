# Known issues and limits — 2.0.5

- **No Windows installer exists.** `NOCTURNE-Setup-2.0.5.exe` was not built. Build it on Windows: see INSTALL.md. Not code-signed.
- **Spotify/SMTC never tested on real Windows** (this and every prior release). Session discovery, metadata, position and track-change behaviour are covered only by simulated-input unit tests.
- Escape fix (NOC-205-01) is not yet exercised in a real Electron window.
- Lyrics import rejects UTF-16 files (clear message; save as UTF-8).
- No in-app UI to browse/restore rotated corrupt library copies (files are preserved on disk; recovery is manual).
- Performance at 1,000 / 5,000 library entries unmeasured. Contrast and screen-reader behaviour unaudited.
- Online lyrics providers remain off by default; their terms/permissions were not reviewed in this release.
- Reports requested by the 2.0.5 brief that were **not produced**: SPOTIFY-SMTC-IMPLEMENTATION, SPOTIFY-WINDOWS-ACCEPTANCE, LYRICS-ENGINE-VERIFICATION, CONSTELLATION-ENGINE-VERIFICATION, LIBRARY-RECOVERY-VERIFICATION, SECURITY-AUDIT, ACCESSIBILITY-REPORT, PERFORMANCE-REPORT, UI-UX-REVIEW, FINAL-PRODUCT-DOCUMENTATION-AUDIT. Earlier-version equivalents in this folder are historical.
