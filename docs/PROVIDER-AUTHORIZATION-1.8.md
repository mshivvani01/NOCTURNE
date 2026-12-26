# Provider authorization (1.8.0)

**Status: no provider is verified as authorized. Online retrieval is disabled.**

## Evidence status (be skeptical)
Provider terms were **not re-researched in 1.8**. The assessment is the 1.7 one (`docs/LYRICS-PROVIDERS-1.7.md`), which itself relied partly on secondary sources.
Before enabling anything, read the provider's current official terms and keep the written permission.

| Provider | Official API | Permission needed | Verdict in this build |
|---|---|---|---|
| Musixmatch | Yes (developer.musixmatch.com) | Paid/commercial plan for full + synced lyrics; free tier is a non-commercial preview; caching and attribution per plan | Adapter dormant: needs API key + agreement |
| LRCLIB | Yes (lrclib.net, no key) | An open API is not a licence over lyric text; no permission statement for third-party display | Adapter dormant: needs written confirmation from maintainers |
| Genius, Spotify | No lyrics API / prohibited | - | Not implemented (no scraping) |

## The gate (code: `electron/lyrics/providers/providerConfig.ts`)
A provider is active only when **all** hold: `NOCTURNE_<P>_ENABLED=1`, `NOCTURNE_<P>_AUTH_REF` (>= 8 chars, e.g. "Musixmatch agreement #1234, signed 2026-..."),
and for Musixmatch `NOCTURNE_MUSIXMATCH_API_KEY`. `<P>` is `LRCLIB` or `MUSIXMATCH`. NOCTURNE cannot verify the reference: setting it is the operator asserting that permission exists.
Variables are read by the Electron **main process** only. Do not commit them; the renderer never sees them (tests scan for this).

## Activation steps
1. Obtain permission/credentials. 2. Set the variables in the environment that launches NOCTURNE. 3. Confirm Settings shows the provider without a "needs..." note.
4. Review `cachePolicy` in the adapter (default: lyric text is never stored) and loosen only if your agreement says so. 5. Test against the live service (not done in this release).

## What happens with no provider
Search returns `no-provider`; the UI says no lyrics are available and offers import; nothing is sent. Imported lyrics are reused for later plays.
