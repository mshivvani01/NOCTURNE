# Lyrics provider investigation and licensing assessment (1.7.0)

**Outcome: no online lyrics provider is enabled in NOCTURNE 1.7.0.** The registry (`electron/lyrics/providers.ts`) is empty.
Reason: none of the investigated services *documents terms that authorise this application to fetch and display lyrics for end users*
without a commercial agreement (or, for the open one, without stating any licence over the lyric text). A reachable public API is not a licence.

## How reliable is this assessment?
Investigated on 2026-11-28. Only **LRCLIB** and **Musixmatch** were looked up in this session, and the pages that could be read were **secondary sources**
(the LRCLIB API text as quoted in a GitHub issue and client-library docs; third-party summaries of Musixmatch plans), not the providers' own current terms pages.
Rows marked *(not re-checked)* come from general knowledge and were not looked up. **Treat every row as a starting point: before enabling any provider, read its
current official terms and get the permission in writing.** Provider names and URLs below are the official ones to start from, not verified links.

## Candidate comparison

| Provider | Official docs / owner | API & key | Licence / permitted use | Commercial use | Attribution | Rate limits | Caching | Synced lyrics | Word-level | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| **LRCLIB** (lrclib.net, open-source) | API docs on lrclib.net; server source `github.com/tranxuanthang/lrclib` | Free, **no key, no registration**; asks clients to send a `User-Agent` with app name/version/link | The API is open and the server code is open-source (docs say "openly accessible to all users and applications"). **No licence over the lyric *text* is stated**; entries are community-contributed, and the underlying songs remain under their owners' copyright. No permission statement for display in third-party apps. | Not addressed | Not required (UA encouraged) | Documentation says none are enforced; client libraries add their own pacing and handle a rate-limit error, so it can change | Not addressed | **Yes** (LRC) and plain | Not in the API (line-level) | **Not enabled.** Technically the best fit, but "no key and no limits" is an access policy, not a grant of rights to lyrics. Needs written confirmation from the LRCLIB maintainers (and an answer on whether rights holders are covered) before use. Adapter would be ~60 lines (see below). |
| **Musixmatch** (developer.musixmatch.com) | Official API and plans pages | API key (server-side only) | Licensed catalogue: lyrics are provided under Musixmatch's licence to API customers. Free/developer tier is **non-commercial and returns only a ~30 % preview**; full lyrics and **synced lyrics** require a paid plan. | **Requires a paid plan / agreement** | Copyright / "powered by" notice required | Plan dependent (free tier is on the order of 2,000 calls/day) | Restricted; **caching rights are an enterprise-plan item** | Yes (subtitles) on licensed plans | **Yes** ("richsync") on licensed plans | **Not enabled: needs a paid agreement and API key the project does not have.** This is the recommended route for a commercial product. Do **not** use community/"free key" wrappers: they are reverse-engineered access that bypasses the plan terms. |
| **Genius** *(not re-checked)* | docs.genius.com | OAuth/token | API returns song **metadata and annotations, not lyric text**. Lyrics on the site cannot be scraped under its terms. | n/a | n/a | n/a | n/a | No | No | **Not usable for lyrics.** |
| **Spotify lyrics** *(not re-checked)* | Spotify Web API | OAuth | **No public lyrics endpoint.** The in-app lyrics are a private feature supplied by a third party; using the private endpoints would be reverse-engineering and is prohibited. | n/a | n/a | n/a | n/a | n/a | n/a | **Excluded by the project rules.** |
| **LyricFind / other B2B lyric licensors** *(not re-checked)* | Vendor sales | Contract | Licensed B2B; terms by agreement | By contract | By contract | By contract | By contract | Yes | Varies | Possible, needs a contract. |
| **Apple Music / MusicKit lyrics** *(not re-checked)* | Apple developer docs | Developer token + user token | Tied to a subscriber's session inside Apple's own SDK; not a general lyric API for third-party display | n/a | n/a | n/a | n/a | n/a | n/a | Not applicable to a Windows SMTC overlay. |
| **Unofficial endpoints** (NetEase/QQ/Kugou scrapers, lyric-site scrapers, Genius page scraping, community-key wrappers) | none | none | No authorisation | – | – | – | – | – | – | **Prohibited by the project brief. Not implemented.** |

## What the project can honestly claim today
- Lyrics for a song come from **files the user imports** (`.lrc` / `.txt`), stored locally and reused automatically for that track (user-provided; the user is responsible for the right to use them).
- **Automatic online discovery is fully built and tested but dormant** because there is no authorised source. The UI says "No lyrics available" / offers import; it never says a provider failed when none exists.

## What is needed to activate automatic discovery
1. Obtain permission: a Musixmatch (or other licensor) agreement/key, **or** written confirmation from LRCLIB that this use is welcome.
2. Add `electron/lyrics/<name>Provider.ts` implementing `RemoteLyricsProvider` (`electron/lyrics/remoteProvider.ts`): `search()` returns candidates, `load()` returns `{kind:'lrc'|'txt', text}`, `isConfigured()` is false until credentials exist.
   Network calls (`fetch`) are allowed **only** in that file (a test enforces it). Keep keys in the main process (e.g. read from `safeStorage`/an env var at runtime); never in `src/` or the preload (a test scans for this).
3. Set its `cachePolicy` to exactly what the terms allow (default: lyric text is never stored; search metadata is kept 10 minutes in memory).
4. Register it in `createRemoteProviders()`, add its row to this file (what is sent, key, limits, caching, attribution), and add its host to the security audit.
5. Run `npm test`; extend `lyricsService17.test.ts` with that provider's recorded response shapes.
No renderer, matching, cache, state-machine or UI changes are needed.

## Data that would be transmitted once a provider exists
Only: **track title, artist, album, duration** of the song currently playing (the `SafeQuery` type has no other fields; a test checks the exact keys), plus the provider's own API credential and the standard network metadata (IP address, TLS). **Never:** account names, Spotify credentials, file paths, playback position/history, device identifiers, or other apps' information. No telemetry or analytics exists in NOCTURNE. The user can switch online lookup off entirely (Settings → "Look for lyrics online automatically") or per provider; when off, nothing is sent.

## Caching rules implemented
| Item | Rule |
|---|---|
| Search results (titles/artists/ids, no lyric text) | memory only, TTL from provider policy (default 10 min) |
| Lyric text | **stored only if the provider's policy sets `textTtlMs > 0`** (default 0 = never); on disk only if `persist` is also true; expired entries are never served, even offline |
| Mixed providers | the most restrictive policy applies to the aggregate |
| User control | Settings → Clear cache wipes memory and disk copies; changing provider settings also clears it |
| Local library | the user's own imports only; persists until deleted; not a cache of online lyrics |
