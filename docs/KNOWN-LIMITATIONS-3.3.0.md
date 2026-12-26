# Known limitations, 3.3.0
- No online provider is authorized or enabled; a stock install retrieves nothing online. Local imported lyrics work as before.
- Musixmatch is blocked in code until its tracking script and "powered by" backlink obligations are implemented and an agreement exists.
- Musixmatch field names are unverified against the live API; LRCLIB adapter never run live.
- The backlink is shown as text, not a clickable link.
- Plain text (TXT) lyrics are not exactly synchronised; Standard LRC word timing is estimated and labelled so.
- Seeking back to the start may be treated as a replay (carried from 3.2.0).
- Not audited/changed in 3.3.0: constellation engine, local library, SMTC helper, window lifecycle, installer.
- No performance, Windows, Spotify, installer, lint, build or `npm audit` result exists for 3.3.0.
- Universal song coverage is not claimed or possible.
