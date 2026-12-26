# Known issues and limitations (1.9.1)

## Unverified (needs a Windows run)
- Everything about real SMTC/Spotify behaviour, window lifecycle, shortcut launch, installer, uninstall, fuses on the packaged exe, high-DPI, fullscreen visuals. See `WINDOWS-VERIFICATION-1.9.1.md`.
- Real frame rate (**no 60 FPS claim**), memory over a long session, flicker on screen.
- Clock accuracy against real SMTC jitter; thresholds (120 ms / 2 s / 0.5 s) are reasoned defaults.

## Not verified in this build environment
- Real `npm ci`, Vitest, `typecheck`, `lint`, `build`, `npm audit`, Electron smoke, packaging (no registry access). See `TEST-REPORT-1.9.1.md`. The added `before-quit`/`will-quit` handlers in `electron/main.ts` were not type-checked.

## Defects / gaps not fixed
1. **Spotify only.** Other SMTC players (browsers, VLC, ...) are intentionally no longer followed. There is no setting to re-enable them.
2. **Polling, not events.** The helper polls once per second; a seek or track change can take up to ~1 s to appear.
3. **Layout compute spikes.** Up to ~95 ms for a 40-word scene on a 1-vCPU Linux container (median 2-16 ms). On slower machines a scene change or window resize may drop a frame. Not moved off the main thread.
4. **Diagnostics have no UI.** `MusicSession.getDiagnostics()` exists; no overlay was added.
5. **Library lives in renderer local storage** (200-entry cap). It is kept on uninstall/upgrade now, but clearing app data removes it. No export/import of the library.
6. **Uninstall leaves the app-data folder** (intentional, see installer document).
7. **Not code-signed.** SmartScreen may warn.
8. **Constrained PowerShell** (Constrained Language Mode, locked-down policies) or security software blocking encoded PowerShell will make media detection report `unavailable`; the demo and imported lyrics still work.
9. `scripts/verify-windows.ps1` still describes the 1.7 demo-only flow; use `MANUAL-TEST-PLAN-1.9.1.md` for music checks.
10. The Linux/Xvfb smoke tests have 4 window-manager checks (maximise/minimise) that cannot pass without a real window manager (1.9.0 note; not re-run).
11. Online lyric providers remain dormant (no authorised provider). Nothing is fetched from the internet.
