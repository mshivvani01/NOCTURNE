# Security report, 3.3.0 (code review of changed paths only; no penetration test; `npm audit` NOT run - no network)

Changes reviewed:
- New wire fields `copyright` (control-character stripped, 300 chars) and `backlinkUrl` (plain https only, no credentials/port/dotless host, 300 chars) pass through `sanitizeLoadResponse`; tests cover javascript:, http:, userinfo, port and oversize. The renderer renders both as text (React text nodes), never as HTML or links, and never fetches them.
- `ProviderHealth` is sanitised on the wire (enum-checked, numbers bounded). It carries no content or secrets; a test asserts the API key does not appear in the status list.
- The Musixmatch gate reduces attack surface: a third-party tracking script is not loaded and no code path exists to load one.
- No new IPC channel, no new network host, no change to the allowlists, CSP, context isolation or Node integration settings.

NOT reviewed in this session: preload/IPC channels outside lyrics, file operations of the library, CSP file, Electron fuses, packaging. `npm audit --omit=dev` was not run. Earlier reports (`SECURITY-AND-PRIVACY-AUDIT-3.0.0.md`) are not re-validated here.
