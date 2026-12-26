# NOCTURNE 4.1.0 Release Notes

## Summary
NOCTURNE 4.1.0 resolves the confirmed V4.0.0 defects, completes strict multi-stage English-only lyrics intelligence, enforces privacy-first onboarding consent, hardens caching and playback synchronization, verifies live `lrclib.net` retrieval, updates contradictory documentation, and ships both Windows NSIS and Portable executables.

## Key Changes
1. **Eliminated Majority-Language Loophole**: Replaced majority-vote acceptance with strict per-line and per-section validation backed by `franc-min` + Unicode script + Romanized markers (`Tamil`, `Hindi`, `Telugu`, `Malayalam`, `Kannada`, `Spanish`, `French`, `Korean`, `Japanese`, `Chinese`, `Arabic`, etc.).
2. **Privacy & Onboarding Enforcement**: `autoDiscovery` defaults to `false` until explicit user consent (`settings.canUseOnlineLyrics()`), including upgrades from V4.0.0. Zero network requests occur prior to consent.
3. **Cache & Sync Hardening**: `LyricsCache v2` persists attribution and sync quality, deduplicates by `trackKey`, and revalidates legacy `v1` entries; `PlaybackClock` rejects out-of-order events.
4. **Windows Packaging**: Added Portable target (`NOCTURNE-4.1.0-Portable.exe`) alongside NSIS (`NOCTURNE-Setup-4.1.0.exe`).
5. **Documentation Alignment**: Removed contradictory dormant-LRCLIB statements from `README.md` and `INSTALL.md`.

## Known Limitations
- Real Windows 10/11 + `Spotify.exe` SMTC acceptance is **externally pending** (built and verified on Linux x64).
- Windows executables are **unsigned**.
