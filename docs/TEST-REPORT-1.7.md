# Automated test report 1.7.0

Environment: Linux x64, Node 22.23.5, npm 10.9.9, 2026-11-28. **Not Windows.** Raw logs: `docs/test-logs/` (1.6.1 logs kept in `docs/test-logs/1.6.1-archive/`).

| Step | Result | Log |
|---|---|---|
| `npm ci` (run with `--ignore-scripts`; an earlier install used `ELECTRON_SKIP_BINARY_DOWNLOAD=1`, so the Electron binary was never downloaded) | pass | `01-npm-ci.log` |
| `npm run typecheck` | pass | `02-typecheck.log` |
| `npm run lint` | pass, 0 warnings | `03-lint.log` |
| `npm test` | **333 / 333 pass** (19 files; 1.6.1 had 242) | `04-test.log` |
| `npm run build` | pass (renderer 343 kB, Electron main/preload compiled) | `05-build.log` |
| `npm run audit:prod` | 0 vulnerabilities | `06-audit-prod.log` |
| Real-Electron smoke scripts | **not run** (no Electron binary here) | – |
| Windows testing, installer build | **not done** | – |

## New coverage (91 tests: 59 in `discovery17.test.ts`, 32 in `lyricsService17.test.ts`)
- **Discovery:** success, no lyrics, unavailable, rate-limited (+Retry-After), unauthorized, timeout, provider that rejects on abort, offline, not-configured/disabled skipped silently, multiple matches, low-confidence never applied, duplicate-search suppression, stale-request cancellation, track change clears synchronously, bounded automatic retry, recovery on `online`, automatic-discovery switch, per-provider switch.
- **Matching:** exact, featured artist, remix, live, acoustic, "Live and Let Die" false-positive guard, explicit/clean/remaster neutral, duplicate titles, wrong artist, duration mismatch, title-only.
- **Cache:** default never stores text, TTL for metadata and text separately, non-persistent text never hits storage, persistence + expiry across restart, clear, corrupt storage, offline serving of valid entries only, expired → refetch.
- **Timeline (session level):** standard LRC = *estimated*, enhanced LRC = *word-exact*, plain text = *unsynchronized*, pause/resume against latest position, track switching. (Parser/segmentation/timeline-engine tests from 1.6.x unchanged and passing.)
- **UI (view-model level):** status text per state, match list, unavailable, manual import fallback, re-import replaces. *React components were not rendered in a browser.*
- **Security:** request/response validation, service limits, secret/network scans, IPC pinning (see `SECURITY-AUDIT-1.7.md`).

## Changed 1.6 tests (intentional)
`security.test.ts`: version 1.7.0; IPC pins updated (handlers 7→11, invokes 4→7, sends 3→4, preload keys +4). `media.test.ts`: lyrics literals gained `discovery`; wording "No lyrics for this track" → "No lyrics available" (spec wording).

## Not covered
Real network providers (none exist), Windows SMTC, real Electron window, visual checks of the Settings panel, performance of long lyrics beyond the 1.6 benchmarks.
