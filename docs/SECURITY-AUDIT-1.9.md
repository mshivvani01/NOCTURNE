# Security audit (1.9.0)
1.9 adds no IPC channels, no network code, no new dependencies and no Electron setting changes. Changes are renderer-side pure logic (clock, layout seed, reduced-motion) and a read-only status field.
All 1.7/1.8 security tests (CSP `connect-src 'none'`, sender checks, strict IPC parsing, network confined to `electron/lyrics/providers/`, no secrets in renderer, fuses) still pass; `npm audit --omit=dev`: 0 vulnerabilities.
Unchanged: SMTC is read-only; no audio capture/loopback; no Spotify OAuth/scraping; closing NOCTURNE does not touch Spotify (code path unchanged; not verified on Windows).
