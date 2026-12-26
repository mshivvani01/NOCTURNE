# Known limitations (1.6.0, reviewed and extended in 1.6.1)
1. **Windows media integration is unverified.** Written and unit-tested against a fake helper on Linux only; the PowerShell/WinRT script has never run on Windows.
   Do not treat Spotify integration as working until `docs/WINDOWS-VERIFICATION-1.6.md` passes.
2. Spotify (and others) may report stale or coarse positions; sync quality depends on what SMTC exposes. Drift under 0.9 s is not corrected.
3. Word timing from line-timestamped LRC is **estimated** (length-weighted interpolation), not karaoke alignment. Only enhanced-LRC word tags give real word times.
4. Plain text is unsynchronized: it follows play/pause only, at a user-set pace.
5. No remote lyrics provider is included, so lyrics must be imported by the user. Matching only knows songs already imported.
6. Scene changes cut to a new constellation with a 0.65 s fade-in (the old scene does not cross-fade).
7. Seeking re-lays-out the current scene (a new shape).
8. NOCTURNE shows lyrics but cannot control the player (play/pause is the player's); the demo Space-key/transport is disabled in music mode.
9. Polling at 1 Hz; PowerShell start-up ~0.5-1 s; blocked PowerShell (policy/AppLocker) => "Media information unavailable".
10. The installer is unsigned and was built on Linux (no Wine); it has not been run. The 1.5 real-Electron smoke script was updated for the new bridge keys but not re-run for 1.6.
11. `canvasResize` > "800x1200 ... violation-free" is a pre-existing flaky layout test (unseeded Math.random in `setWords`); it failed once in one of several full runs and passed on every isolated run.
12. Imported lyrics are stored in localStorage (~1.5 M chars total cap); no export/delete UI yet (library API supports remove).
13. **(1.6.1) The PowerShell/WinRT helper is still unexecuted on Windows.** 1.6.1 reviewed the script by reading it only; no PowerShell was available to even syntax-check it in the recovery environment.
14. **(1.6.1) No 1.6.1 installer was built** and `npm run verify:fuses` / the installer/uninstaller checks were not re-run (the 1.6.0 results in `TEST-REPORT-1.6.md` are historical).
15. **(1.6.1) `[mm:ss:xx]` vs `[h:mm:ss]` is ambiguous.** A stamp such as `[01:23:45]` is read as hours:minutes:seconds. Very rare legacy files that use `mm:ss:xx` with a two-digit first field would be mis-timed.
16. **(1.6.1) Enhanced-LRC words before the first `<tag>`** now keep their text and take the line's own timestamp (previously they were silently dropped). That timing is the line start, not a per-word value.
17. **(1.6.1) A media session with no title** (a player between songs, or a source that exposes no metadata) now clears the previous song's lyrics and restores the demo. A session that disappears entirely (player closed) still pauses and keeps the constellation.
18. SMTC exposes one "current" session; if several players run, Windows decides which one is current.
19. `src/services/lyrics/importPreview.ts` and `LyricsImportPanel.tsx` import two pure helpers from `electron/lyricsFile.ts` (no Node/Electron APIs); this couples the renderer bundle to that file.
