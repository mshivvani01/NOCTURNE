# Playback, synchronisation and constellation results (1.9.1)

All results are from Linux with **simulated** player positions and a fake helper process. They show the logic is correct under the simulated inputs. **They are not measurements of Spotify or Windows.**

## Playback clock (`PlaybackClock`, automated)
| Requirement | Result | Evidence |
|---|---|---|
| Position advances while playing | verified (simulated) | `playback19.test.ts`, `windows191.test.ts` |
| Stable while paused; resume from the right place | verified (simulated) | same |
| Seek forward/backward | verified (simulated) | same + `lyricsFixtures191.test.ts` |
| Track change resets, nothing reused | verified (simulated) | `clock reset`, diagnostics test |
| Duration boundary respected | verified (simulated) | `playback19.test.ts` |
| Missing position/duration does not crash | verified (simulated) | `windows191.test.ts` (missing metadata), `playback19.test.ts` |
| Drift corrected smoothly | verified for the algorithm (dead band 120 ms, slew <= 2 s, seek beyond) | unverified against real SMTC jitter |
| **New:** diagnostics (last SMTC update, estimated vs last confirmed position, drift + correction kind, pending slew, playback state, quality) | implemented as `PlaybackClock.diagnostics(at)` and `MusicSession.getDiagnostics()`; 8 tests | **No on-screen panel was added** (could not be type-checked here); it is an API only |

## Lyric synchronisation with real files (`test-fixtures/lyrics/`, automated)
| Format | Timing label | Verified |
|---|---|---|
| Enhanced LRC | `word-exact`: file times kept verbatim | active word, ordered one-time reveals, pause/resume, seek both ways, boundary jitter without re-seek, completion |
| Standard LRC | `line-estimated`: line starts exact, words interpolated | labelled estimated; ordering and line-interval containment |
| TXT | `unsynchronized`: progressive reading, play/pause only | holds while paused, resumes |
| Track change | - | `clear()`/`load()` leave no words, position or events from the previous song |

"Flicker" was tested as: report jitter within the 0.35 s tolerance never triggers a re-seek and the revealed count never decreases. Visual flicker on screen is **not** measured.

## Constellation
| Item | Status |
|---|---|
| Layout quality (star overlap, label overlap, line crossings, edge clipping) | 0 violations in 180 generated layouts (1280x720, 1920x1080, 2560x1440; 20 and 40 words; 30 seeds each) |
| Stable positioning | music-mode layout is seeded from the scene's words (1.9.0 tests still pass) |
| Reduced motion, animation-loop cleanup, resize debounce | covered by existing 1.9.0 tests (still passing) |
| **Layout compute time** (CPU, Node, 1 vCPU Xeon 2.1 GHz): medians 2.4-16.1 ms; p95 up to 59 ms; **max 95 ms** (1920x1080, 40 words) | One-off per scene or debounced resize, not per frame. A single outlier above 16.7 ms on a slower machine can drop frames at a scene change. **Not fixed**; see KNOWN-ISSUES |
| **Frame rate / 60 FPS** | **NOT MEASURED. No claim is made.** Needs a GPU-backed Windows run (`scripts/perf-harness.cjs` exists) |
| High-DPI, fullscreen/maximised visuals, glow/fade appearance, memory-leak soak | **not verified** (no display); cleanup logic is unit-tested only |

## Manual Windows scenarios
All of TEST A-G: **not performed** (see MANUAL-TEST-PLAN-1.9.1.md).
