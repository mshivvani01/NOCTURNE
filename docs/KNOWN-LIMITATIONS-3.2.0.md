# Known limitations (3.2.0)

1. **Live online retrieval is not operational.** Both providers are dormant (no authorization/credentials exist). Adapters were exercised only against fake HTTP. Without a configured provider, songs get lyrics only from the local library (imported `.lrc`/`.txt`).
2. **Musixmatch display obligations are not implemented** (copyright field display, restrictions, tracking script, powered-by image/backlink). The adapter must not be enabled until they are (`PROVIDER-AUTHORIZATION-3.2.0.md`).
3. Provider terms were **not read from the official pages** in this session (see the authorization document).
4. **No word-level timing from either provider adapter** (Musixmatch richsync is not implemented; LRCLIB has none). Line-timed LRC is shown with estimated words and labelled so.
5. Wrong-version risk remains inherent to metadata matching; weak/tied matches ask the user, strong clearly-leading matches are applied automatically (so a mislabelled provider entry that agrees on title, artist and duration would be applied).
6. Spotify only (SMTC sessions of other apps are ignored by design, as in 3.1.x); Windows 10 1809+/11 only. Seeking back to the very start while playing is treated as a replay (new track-change, lyrics re-resolved).
7. **No Windows/Spotify run was made** (authoring environment: Linux). All Windows acceptance is pending: `WINDOWS-ACCEPTANCE-3.2.0.md`. No installer was built; not code-signed. No frame-rate claim is made.
8. The provider config file is plain text on disk (API key inside); environment variables are the alternative.
9. The acceptance harness still names its generated reports `*-3.1.1.md`.
