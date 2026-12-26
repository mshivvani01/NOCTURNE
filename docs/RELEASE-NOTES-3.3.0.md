# NOCTURNE 3.3.0 release notes

**Development build. Not production-ready. No installer was built or verified.**

Fixed: retrieved lyrics now show who they came from (and any required rights-holder line); matcher no longer ties forever on otherwise-identical releases that differ by album; provider User-Agent version.
Added: provider health in Settings; Musixmatch held dormant by code until its display obligations exist; honouring of `restricted` lyrics.
Unchanged: no provider is enabled by default; nothing is sent anywhere in a stock install; manual LRC/TXT import remains the fallback and the library behaves as before.

Verification: see `TEST-REPORT-3.3.0.md`. Real Vitest, lint, build, audit, installer, Windows and Spotify runs are outstanding.
