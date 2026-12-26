# NOCTURNE 4.1.0 User Guide

## 1. Installation & SmartScreen
- **Installer (`NOCTURNE-Setup-4.1.0.exe`)**: Standard Windows x64 NSIS per-user installer with Desktop and Start Menu shortcuts. No autostart.
- **Portable (`NOCTURNE-4.1.0-Portable.exe`)**: Standalone Windows x64 executable; run from any folder without installation.
- **Unsigned Binary Notice**: Both binaries are not code-signed. If Windows SmartScreen displays *"Windows protected your PC"*, verify the SHA-256 hash against `docs/SHA256SUMS.txt`, click **More info**, and select **Run anyway**.

## 2. First-Launch Privacy Onboarding
On first launch, online lyrics lookup is **disabled (`autoDiscovery: false`)** until you choose:
1. **Enable Automatic English Lyrics**: NOCTURNE reads playback metadata (title, artist, album, duration, position) from Windows SMTC and queries **LRCLIB** (`https://lrclib.net`). No Spotify password, API key, or subscription is required. English filtering runs locally.
2. **Use Offline Mode Only**: Zero network requests are made. You can still use imported `.lrc`/`.txt` files, previously cached tracks, and the built-in demo.

You can change or revoke this consent anytime in **Settings**.

## 3. Using NOCTURNE with Spotify Desktop
1. Launch NOCTURNE and complete onboarding.
2. Open **Spotify Desktop** (conventional or Microsoft Store) and play an English song.
3. NOCTURNE automatically detects Spotify (ignoring browsers and other media players), retrieves synchronized English lyrics from LRCLIB, and renders words as illuminated stars in a constellation.
4. Pausing, seeking, and switching tracks automatically synchronize or replace the constellation.

## 4. English-Only & Mixed-Language Policy
- **English tracks**: Displayed automatically.
- **Non-English tracks**: Suppressed with `"NOCTURNE currently supports English lyrics only."`
- **Mixed-language tracks**: Only validated English sections are displayed; non-English sections are suppressed while preserving original timestamps and playback timing.
- **Instrumental tracks**: Displays instrumental status.
- **Missing lyrics**: Displays unavailable status (you can import `.lrc`/`.txt` manually in Settings).

## 5. Sync Quality Labels
- **Enhanced LRC (`<mm:ss.xx>`)**: Genuine word-level timestamps (`word-exact`).
- **Standard LRC (`[mm:ss.xx]`)**: Line-synchronized; word timings are interpolated (`estimated`).
- **Plain Text (`.txt`)**: Unsynchronized progressive reading.
