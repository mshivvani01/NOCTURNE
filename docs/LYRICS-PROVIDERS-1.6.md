# Lyrics providers (1.6)

Lyrics may come only from (1) files the user imports, (2) licensed services, (3) other explicitly authorized sources. A public API is **not** a licence.

## Shipped: `local-library` (`LocalLibraryProvider`)
- Source: .lrc / .txt files the user chose in the native dialog. Authorization basis: user-provided (the user is responsible for having the right to use them).
- Data transmitted: **none** (stored in the app's localStorage on this machine; removed with the app data on uninstall).
- Credentials: none. Rate limits: none.
- Matching: explicit user association first; otherwise deterministic scoring (title + artist + duration/album); only an unambiguous strong match is used automatically,
  everything else is offered for the user to choose. Title-only and different-artist matches are never auto-used.

## Adding a licensed/authorized provider
Implement `LyricsSourceProvider` (`src/providers/lyrics/types.ts`) and register it in `useMusicSession`. Before shipping it, add a section here stating:
source/owner, the licence or agreement that authorizes this use, exactly what is sent (e.g. title/artist/duration), credentials needed, rate limits, and whether
the service returns word-level timestamps. The renderer CSP is `connect-src 'none'`: network access must be implemented in the main process behind a
validated IPC channel and added to the security audit. **No such provider is included, and none is claimed to be licensed.**

## Formats
LRC: `[mm:ss.xx]`, multiple stamps per line, `[ti:][ar:][al:][length:][offset:]`, enhanced `<mm:ss.xx>` word tags (real word timing). Plain text: unsynchronized, user-set pace.
