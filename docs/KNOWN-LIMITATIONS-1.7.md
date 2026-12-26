# Known limitations (1.7.0) — read this first

1. **There is no working automatic online lyrics source in this build.** No investigated provider documents terms that authorise this use (see `LYRICS-PROVIDERS-1.7.md`). Everything around it is implemented and tested, but the registry is empty. Until an authorised provider is added, lyrics come from imported `.lrc`/`.txt` files (reused automatically for that song afterwards).
2. The provider tests use fake providers; **no real provider was contacted** (none exists, and the sandbox cannot validate third-party terms).
3. **Nothing was run on Windows.** SMTC detection, Spotify detection, position updates, session disappearance and the installer are unverified here (as in 1.6.x). Windows only publishes position periodically: NOCTURNE extrapolates between updates while playing and never claims real-time precision.
4. Real-Electron smoke scripts (`scripts/smoke-*.cjs`) were **not run** for 1.7 (the Electron binary was not downloaded in this environment). 1.7 UI additions (Settings panel, status wording) are unit-tested at view-model level but not visually checked.
5. **No installer was built** (`NOCTURNE-Setup-1.7.0.exe`): the build host is Linux without Windows/Wine. Build on Windows: `npm ci && npm run dist`.
6. Per-provider settings toggles are rendered from the main-process provider list, which is empty, so that part of the UI is untested visually.
7. Match confidence: version tags cover common English/Spanish markers (live, remix, acoustic, instrumental, demo, sped-up…). Titles with unusual version wording may still be treated as the same recording; the artist and duration checks still apply, and non-strong matches always go to the user.
8. Word-level timestamps from a provider (e.g. a licensed "richsync") are **not parsed** yet: the timeline accepts enhanced-LRC `<mm:ss.xx>` tags only. A provider returning word timing should convert it to enhanced LRC in its adapter.
9. The local library is `localStorage` (≈5 MB Chromium quota; app-enforced cap 200 entries / 1.5 M characters).
10. Settings "automatic discovery" is stored in the renderer (see security audit note).
