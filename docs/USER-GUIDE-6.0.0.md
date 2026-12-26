# NOCTURNE 6.0.0 User & Troubleshooting Guide

## Quick Start

1. **Choose How to Run**:
   - **Recommended for quick testing**: Run `NOCTURNE-6.0.0-Portable.exe` directly from any folder (no installation required).
   - **Standard installation**: Run `NOCTURNE-Setup-6.0.0.exe` (per-user install, no administrator rights required).
   - Both executables are unsigned; if Windows SmartScreen prompts, verify the SHA-256 hash in `docs/SHA256SUMS.txt` and choose **More info -> Run anyway**.
2. **One-Time Privacy Consent**: On first launch, choose **Enable Automatic English Lyrics** to allow sending song title, artist, album, and duration to **LRCLIB** (`lrclib.net`), or **Use Offline Mode Only** to disable all online requests.
3. **Play an English Song in Spotify Desktop**: Open Spotify Desktop and play an English song. NOCTURNE reads playback metadata and position from Windows media controls (SMTC), retrieves matching synchronized English lyrics from LRCLIB, renders words as illuminated stars connected into constellations, and follows playback in real time.

## Automatic Behavior

- **No Manual Imports Required**: Supported English songs on Spotify Desktop load automatically after consent.
- **English-Only Filtering**: Enabled by default. Non-English tracks and non-English or ambiguous sections inside mixed-language songs are suppressed while preserving timestamps and timeline timing.
- **No Demo Fallback During Spotify Playback**: If lyrics are unavailable, instrumental, or non-English while Spotify is active, NOCTURNE displays a clear status instead of substituting demo lyrics.
- **In-App Diagnostics**: Open **Settings -> Diagnostics…** to view live Spotify session state, match confidence, English classification, suppressed section count, provider latency, and export a redacted diagnostic report.

## Troubleshooting

- **Waiting for Spotify**: Ensure Spotify Desktop is open and playing or paused with a visible Windows media session.
- **Offline / Provider Unavailable**: Check internet connectivity or wait for bounded automatic retry; cached tracks remain available offline.
- **Resetting Consent**: Open **Settings** and toggle **Look for lyrics online automatically** at any time.
