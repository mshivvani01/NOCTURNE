# Provider authorization status, 3.3.0

**No provider is authorized for NOCTURNE. No live request to either provider was made in this work. Nothing here is a license, a permission or legal advice.** The gates from 3.2.0 are unchanged: a provider is asked only with an explicit enable switch, a written-authorization reference (>= 8 characters) and (Musixmatch) an API key.

| Provider | Status | What stands in the way |
|---|---|---|
| LRCLIB | DORMANT. Adapter complete, never run against the live service. | Written confirmation from the operator appropriate to NOCTURNE's intended use (a desktop app querying per played track). Not obtained. |
| Musixmatch | DORMANT and now **blocked in code** (`obligations-pending`). | Agreement/plan covering this distribution (not obtained); tracking script (not implemented); "powered by" image linked to the returned backlink (not implemented); CSP and security review for any third-party script (not done). |

## What 3.3.0 added for compliance
- Rights-holder line (`lyrics_copyright`) shown verbatim with the lyrics; provider attribution shown; provider backlink shown **as text only**, validated to plain https. NOCTURNE never fetches or opens it.
- `restricted` lyrics (withheld for the caller's country/plan) are treated as "no lyrics" and never displayed.
- Field names for Musixmatch (`restricted`, `lyrics_copyright`, `backlink_url`) come from recollection of its public method documentation and were **not verified against the live API**. Treat as unconfirmed until tested under a real agreement.
- Request limits / plan restrictions: the adapter honours rate-limit replies via the service cool-down. Plan-specific quotas are unknown and not modelled.

## Data sent when a provider is enabled
Title, artist, album, duration of the current track only. No playback history, no identifiers. Unchanged since 3.2.0.

## Caching
Retrieved lyric text is **not persisted by default**. Any change to that needs the provider's written permission.

## Remaining external dependencies (cannot be completed in code)
Written authorization for LRCLIB; an agreement and plan for Musixmatch; approved tracking-script and backlink-image design; live verification of both adapters.
