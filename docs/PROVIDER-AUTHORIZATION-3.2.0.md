# Provider authorization (3.2.0)

**Status: NO provider is authorized for NOCTURNE. Online retrieval is DISABLED and was never tested against a live service. No authorization, permission, credential or licence was invented or assumed.**

## What was (and was not) verified on 2026-12-01
The session could not open the providers' own terms pages (the fetch tool only reads pages returned by search, and the official terms pages were not among the results). Evidence obtained:

| Source (secondary) | What it said |
|---|---|
| LRCLIB repository documentation summary (via docsearch.algolia.com) | Describes LRCLIB as "a high-performance, free service for finding and contributing synchronized lyrics". It does **not** address licensing/copyright of lyric text, commercial use, rate limits, User-Agent requirements or attribution (those topics are simply absent from it). |
| Musixmatch API description (jentic.com) | Use the API "for licensed lyrics search, retrieval, and music metadata only"; read the API terms to confirm compliance; display the `lyrics_copyright` value whenever lyrics are shown; apply the country restrictions returned with the content; add Musixmatch's lyrics tracking script; show a "Lyrics powered by" image linked to the returned backlink URL; per-day request limits apply. |
| 1.7/1.8 assessment (unchanged, `docs/LYRICS-PROVIDERS-1.7.md`) | Free Musixmatch tier = non-commercial ~30 % preview; full/synced lyrics and caching need a paid plan/agreement. |

**Conclusion:** neither provider's *official current terms* were read. An open API (LRCLIB) is an access policy, not a licence over lyric text; Musixmatch is licensed only to customers on an appropriate plan. Both therefore remain dormant.

## What must be obtained before activation
**Musixmatch**
1. A Musixmatch API agreement/plan that covers: full lyrics, synced (subtitle) lyrics, display in a distributed desktop application, and (if wanted) caching/storage. The free plan is explicitly not enough.
2. An API key issued to the distributor, stored only on the machine/installer config (never in the repository).
3. Implementation of the plan's **display obligations before first use** - none of these exist in the 3.2.0 adapter: show `lyrics_copyright`; honour the country/restriction fields; the Musixmatch tracking script and the "Lyrics powered by" image + backlink (the 3.2.0 adapter only returns a generic attribution string and drops these fields). Loading a third-party tracking script into the sandboxed renderer would also need a CSP/security review. Do not enable the adapter until this is done and approved by Musixmatch.
4. Set `cachePolicy` to exactly what the agreement states (default: lyric text never stored).

**LRCLIB**
1. Written confirmation from the LRCLIB maintainers that use in NOCTURNE is welcome, including their statement on rights-holders/lyric ownership, and any rate-limit/User-Agent requirements (the adapter already paces to ~1 request/s and sends `NOCTURNE/3.2.0`).
2. Keep the confirmation; reference it in the authorization reference.
3. Decide separately whether you are comfortable displaying community-contributed lyrics of copyrighted songs; the API being open does not settle that.

## The gate (unchanged; code `electron/lyrics/providers/providerConfig.ts`)
A provider is active only if **all** hold: explicit enable, an authorization reference of >= 8 characters (who granted it, where the document is), and credentials where required. NOCTURNE cannot verify the reference; entering it asserts that the permission exists.

Configure by **either**
- environment variables: `NOCTURNE_<P>_ENABLED=1`, `NOCTURNE_<P>_AUTH_REF=...`, `NOCTURNE_MUSIXMATCH_API_KEY=...` (`<P>` = `LRCLIB` | `MUSIXMATCH`), optional `NOCTURNE_LRCLIB_USER_AGENT`; **or** (3.2.0)
- the file `%APPDATA%\NOCTURNE\lyrics-providers.json` (the app's userData folder; created by you, never by NOCTURNE):
```json
{ "lrclib":     { "enabled": true, "authorizationRef": "email from <maintainer>, <date>, <where kept>" },
  "musixmatch": { "enabled": true, "authorizationRef": "agreement <no.>, <date>", "apiKey": "..." } }
```
Only the boolean `true` enables. The file is read in the main process only (16 KB cap, never logged, never sent over IPC; real environment variables override it). It is plain text: protect it with normal file permissions, or use environment variables / a deployment mechanism you trust. Settings shows each provider's state without ever showing secrets.

## Then verify
Restart NOCTURNE, open Settings -> "Automatic lyrics": the provider must show without a "needs..." note. Play a song on Spotify and confirm lyrics appear. **This live test has not been performed and no claim of working online retrieval is made.**

## Data sent once a provider is active
Title, artist, album and duration of the current track, plus the provider API key (Musixmatch) and the IP address inherent to the request. Nothing else (no account, device, file path, history, playback position). Disclosed in Settings.
