# Security audit 1.7.0

Scope: delta from 1.6.1. Method: code review plus automated tests (`src/__tests__/lyricsService17.test.ts`, `security.test.ts`). No external penetration test.

| # | Property | Result | Evidence |
|---|---|---|---|
| 1 | Electron hardening unchanged (contextIsolation, sandbox, nodeIntegration off, webSecurity, fuses, no devtools in prod) | Held | `security.test.ts`, `1.7 security invariants` |
| 2 | Renderer has no network: CSP `connect-src 'none'`, session request filter allows only file/data/blob | Held | unchanged; test |
| 3 | No `fetch`/XHR/WebSocket/URLs in `src/` or preload | Held | source scan test |
| 4 | Network I/O allowed only in `electron/lyrics/providers*` files | Held (no such file exists yet) | scan test |
| 5 | No API keys/secrets/`process.env` in renderer or preload; Vite does not inject env | Held | scan test |
| 6 | New IPC: 3 invoke + 1 send, literal channel names, sender must be our window/top frame/our page | Held | tests; counts pinned (handlers 11, invokes 7, sends 4) |
| 7 | Payload validation: exactly one plain object, whitelisted keys only (unknown keys, arrays, class instances, prototype tricks rejected), id regexes, length caps, control/bidi characters stripped, numeric ranges | Held | protocol tests |
| 8 | Replies rebuilt field by field in main, preload and renderer (triple check); internal errors collapse to `{status:'error'}` (no stack/secret leakage) | Held | tests |
| 9 | Providers cannot impersonate each other (service stamps `providerId`) and receive only `SafeQuery` | Held | tests |
| 10 | Timeouts (8 s), abort on cancel/supersede, per-provider cool-down after rate limit, global call budget (20 / 10 s), max 4 in flight | Held | tests |
| 11 | A provider that rejects on abort could mask a timeout as a generic error | **Found and fixed during 1.7 testing** (service and resolver) | regression tests |
| 12 | Lyric text size cap (256 KB) on every hop | Held | tests |
| 13 | Retrieved lyrics not persisted unless the provider policy allows; clear-cache works; non-persistent text never reaches storage | Held | cache tests |
| 14 | Telemetry / analytics | None added; scan test forbids `telemetry|analytics|crashReporter.start` in main | test |
| 15 | Safe external URL handling | No external URLs are opened or rendered by 1.7 (attribution is plain text) | review |
| 16 | `npm audit --omit=dev` | 0 vulnerabilities | `docs/test-logs/06-audit-prod.log` |

## Residual risks / notes
- The "automatic discovery" switch lives in renderer settings; main enforces it only through the `disabled` list it receives. With no provider compiled in this is moot; when one is added, consider also persisting the master switch in the main process.
- Provider credentials are not yet handled (no provider). Recommended: main-process only, `safeStorage`-encrypted, never logged.
- TLS/host pinning and URL allow-listing must be added with the first real provider (fixed https host, no redirects off-host).
- Local Storage is plain text on disk (user-imported lyrics are the user's own files).
