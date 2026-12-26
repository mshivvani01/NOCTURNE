# NOCTURNE 6.1.0 Windows Acceptance Checklist

**Status:** `PENDING_WINDOWS_EXECUTION` (built on Linux x64; requires real Windows 10/11 + Spotify Desktop verification).

Run on Windows 10/11 PowerShell:

```powershell
.\VERIFY-NOCTURNE-WINDOWS.ps1
```

## Manual & Visual Verification Items for 6.1.0

1. **Onboarding & Privacy**: First launch shows privacy onboarding; online discovery stays disabled until consent.
2. **Spotify SMTC Detection**: Playing an English song in Spotify Desktop automatically detects the track, fetches LRCLIB synchronized lyrics, and renders the constellation.
3. **Track Switching & Language Gate**: Switching songs replaces the previous constellation; non-English or mixed-language tracks are filtered per strict English-only rules.
4. **Flowing Border Light & Corners**: Verify smooth continuous purple/blue/soft-white perimeter motion with strongest glowing arcs/clusters at all four corners and zero distraction from lyrics.
5. **Settings & Cinematic Mode**: Verify Settings controls for border glow toggle, intensity, speed, corner emphasis, cinematic mode (`cinematic-idle`), and `F11` fullscreen toggle.
