# NOCTURNE — Music in the stars

[Project website](https://mshivvani01.github.io/NOCTURNE/) · [Releases](https://github.com/mshivvani01/NOCTURNE/releases) · [Issues](https://github.com/mshivvani01/NOCTURNE/issues)

**6.1.1 Public Beta** is a free, independent Windows x64 desktop lyric visualizer. The public build uses local, user-authorized lyrics only. **Live online retrieval is NOT operational** in the public beta. Windows + real Spotify Desktop acceptance remains **NOT ACCEPTED** until manual testing is recorded.

## What it does
- Follows Spotify Desktop playback through Windows media session controls; does not play, capture, download or control Spotify audio.
- Displays synchronized, imported LRC lyrics as animated constellations with flowing corner lights, English-only filtering and adjustable timing.
- Enhanced LRC supplies word timing; standard LRC has line timing and estimated word timing; plain TXT is untimed.
- Uses a separate installation identity from the prior personal 6.1.0 build. Online providers are absent in the production main process and the renderer resolves only local lyric files.

## Use
1. Download the 6.1.1 public-beta installer or portable executable from [GitHub Releases](https://github.com/mshivvani01/NOCTURNE/releases) when the automated build publishes them.
2. On Windows 10 1809+ / 11 x64, start Spotify Desktop, then NOCTURNE Public Beta.
3. In Settings, import a timed LRC or text file you have the right to use; associate it with the current song. The local library matches it on future plays.
4. Adjust timing and glow in Settings; F11 toggles cinematic mode.

The binaries are unsigned; Windows may warn. Check the SHA-256 release manifest and provenance before running. No Spotify account credentials, paid service, or third-party server are needed.

## Build from source
Node.js 22.12+ and npm. Run `npm ci`, `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build`. On x64 Windows, `npm run dist` packages the installer and portable executable. CI performs checks and creates a prerelease only if packaging succeeds. Read [the public beta verification checklist](docs/PUBLIC-BETA-6.1.1.md).

## Attribution and rights
Project author: mshivvani01. Copyright 2026. No open-source license has been selected for the project's own code; third-party packages remain subject to their respective licenses. The site and application are independent of Spotify. No lyric catalog or audio files are bundled. The demonstration uses placeholder text. Historical documentation describes prior personal builds, not current beta capabilities.

Online lyric service integration is retained only as dormant development adapters and tests; it must not be enabled in a public build until appropriate authorization is established.
