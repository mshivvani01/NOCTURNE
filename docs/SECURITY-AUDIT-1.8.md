# Security audit (1.8.0)
Scope: the 1.8 changes only; 1.7 controls are unchanged and re-checked by the existing tests (all still pass).

| Control | Result | Evidence |
|---|---|---|
| Renderer network blocked (CSP `connect-src 'none'`, request filter) | unchanged | `lyricsService17.test.ts` |
| Network only in main, only in `providers/` | pass | test scans `electron/` and `src/` |
| Secrets not in renderer/preload/IPC; not in errors or results | pass | `providers18.test.ts` (key never in results/errors; status sanitiser drops extra fields) |
| https-only, exact host, no port/userinfo, no redirects, credentials omitted | pass | `providers18.test.ts` |
| Response size cap, strict JSON, malformed data rejected | pass | `providers18.test.ts` |
| Timeouts, cancellation, rate limit, cool-down after 429 | pass | `providers18.test.ts` |
| Dormant by default; permission gate | pass | `providers18.test.ts` |
| Electron: contextIsolation, nodeIntegration off, sandbox, fuses | unchanged | existing tests |
| `npm audit --omit=dev` | 0 vulnerabilities | `docs/test-logs-1.8/06-audit-prod.log` |

Residual risks: Musixmatch requires the key in the URL query (its API design); URLs are never logged or returned, but the key is visible to Musixmatch and any TLS-inspecting proxy.
Environment variables are visible to the user's own processes. No live-service or Windows testing was done.
