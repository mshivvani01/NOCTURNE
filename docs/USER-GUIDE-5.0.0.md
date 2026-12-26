# NOCTURNE 5.0.0 User Guide

## Getting Started

1. **Install or Launch**: Run `NOCTURNE-Setup-5.0.0.exe` to install NOCTURNE for Windows (per-user install, no administrator rights required), or run `NOCTURNE-5.0.0-Portable.exe` directly without installation.
2. **One-Time Privacy Onboarding**: On first launch, NOCTURNE asks for consent before enabling online LRCLIB lyrics lookup. Online discovery remains disabled until you opt in.
3. **Play Music on Spotify Desktop**: Open Spotify Desktop and play an English song. NOCTURNE automatically detects the active track via Windows SMTC (`GlobalSystemMediaTransportControlsSessionManager`), retrieves synchronized English lyrics from LRCLIB, renders words as illuminated stars connected in constellations, and follows playback in real time.

## Automatic Behavior & Language Filtering

- **English-Only Mode (Default)**: Enabled by default. Confidently English lyrics are displayed automatically; non-English tracks and non-English or ambiguous sections inside mixed-language songs are suppressed while preserving original timestamps and playback timeline.
- **Instrumental & Missing Lyrics**: Instrumental tracks show an instrumental status; tracks without synchronized lyrics show an unavailable status. Active Spotify sessions never fall back to demo lyrics.
- **Manual Import (Optional)**: You can still import `.lrc`, enhanced LRC, or `.txt` files from the Library drawer. English-only filtering applies consistently to imported, cached, and library lyrics.
- **Multilingual Mode (Opt-In)**: If you want to view non-English lyrics, disable English-only filtering in Settings.
