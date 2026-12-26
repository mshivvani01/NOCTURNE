# Escape runtime verification (real Electron window, Linux)
Environment: Linux 6.18 container, Node v22.23.5, Electron 45.5.0, Xvfb 1920x1080x24 + Openbox 3.6.1 + xdotool 3.20160805.1. Not Windows.
Script: `scripts/smoke-escape.cjs`. Log: `docs/test-logs-2.0.4/final-smoke-escape.log` (**20/20**).

## Important finding
Playwright's `page.keyboard.press` sends keys over CDP, which **does not trigger** the main-process `before-input-event` that arms the watchdog. A first version of this test passed even against the buggy 2.0.2 build, so it proved nothing. The final script sends **real X11 key events with xdotool**.

## Negative control (bug reproduced)
Same script against a 2.0.2 build: Settings closes on Escape, then **"NOCTURNE still running 3.6 s after Escape" FAILS** and the app is gone (`docs/test-logs-2.0.4/smoke-escape-against-2.0.2-build.log`). 2.0.3/2.0.4 passes.

## Scenarios (2.0.4 build)
| Scenario | Result |
|---|---|
| Escape closes Settings / Library / Import / Diagnostics; app alive 3.6 s later (> 2.5 s watchdog) | PASS x4 |
| Panels still usable afterwards | PASS |
| Escape x5 with no panel: one orderly shutdown, exit code 0 | PASS |
| Reopen: fresh watchdog; panel Escape does not quit; close button exit 0 | PASS |
| Renderer unresponsive then responsive (**synthetic event emitted**, renderer not truly hung): not force-quit | PASS |
| Renderer unresponsive, never recovers (**synthetic**): force-quit within ~2.5 s | PASS |

Note: repeated Escape on an open panel closes the panel with the first press and quits with the next (no panel open); that is the intended behaviour. "No competing timers" is proven by the fake-timer unit tests (`release203.test.ts`), not at runtime.
## Not verified
Windows; a genuinely hung renderer; the "genuine close request completes" path beyond the close button.
