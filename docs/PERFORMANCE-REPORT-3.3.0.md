# Performance report, 3.3.0

**No performance measurement was made.** No Electron, no GPU, no Windows, no Spotify, no one-hour run, no 20-track run. No numbers are reported because none exist; none are estimated.

Changed code paths with performance relevance: the matcher now computes one extra number per candidate (O(candidates), at most the provider's candidate cap; negligible by inspection, not benchmarked); `NowPlaying` renders one additional short text node only when credit exists. No change to the renderer/constellation engine.

Targets to measure on Windows 11 (not yet set from data): startup to first frame, track-change to old-lyrics-cleared (must be synchronous), detection latency, lookup latency, frame rate and CPU/memory over a one-hour run with >= 20 track changes. The existing harness in `scripts/perf-harness.cjs` and `scripts/bench` was not run.
