# NOCTURNE 6.0.0 Performance Report

## Measured Metrics

- **Language Inference (`[EVAL-500]`)**: 426.2 ms across 1,040 samples (**0.410 ms/sample**). Repeated classification of identical lyric payloads is memoized via `detectLyricsLanguageCached()` (128-entry LRU cache).
- **Live LRCLIB Network Latency**: **267–495 ms** across 10 real tracks (`NOCTURNE/6.0.0`).
- **Production Bundle (`vite build`)**: 1.85 s; renderer JS `535.01 kB` (`191.87 kB` gzipped), CSS `9.43 kB` (`2.66 kB` gzipped).
- **Unit & Integration Test Suite (`vitest run`)**: 31.78 s for 881 executed tests.
- **Electron Runtime Smoke (`smoke-electron.cjs`)**: Clean startup, window maximize/restore/minimize, canvas resize, and playback in `Electron 45.5.0` under `Xvfb` + `openbox`.

Windows GPU frame pacing and live `Spotify.exe` SMTC CPU/memory usage are measured on-device via `VERIFY-NOCTURNE-WINDOWS.ps1 -LaunchCheck`.
