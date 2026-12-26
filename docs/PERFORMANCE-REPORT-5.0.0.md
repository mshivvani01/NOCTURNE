# NOCTURNE 5.0.0 Performance Report

## Measured Language Detection Latency

- **1,040-Sample Evaluation (`[EVAL-500]`)**: 489.7 ms total across all 1,040 samples (**0.471 ms/sample**).
- **Caching Optimization**: `detectLyricsLanguageCached()` provides a 128-entry LRU memoization cache in `src/services/lyrics/languageDetector.ts` so repeated lookups of the same lyric payload avoid re-running multi-stage classification.

## Measured Live LRCLIB Latency

- Across 10 real tracks queried against `https://lrclib.net/api/get` and `/api/search`, observed network round-trip latencies ranged from **232 ms to 603 ms**.

## Hardware Runtime Note

- Windows GPU/FPS constellation rendering and live `Spotify.exe` SMTC polling latency were not measured in this Linux x64 build environment and are covered in `VERIFY-NOCTURNE-WINDOWS.ps1`.
