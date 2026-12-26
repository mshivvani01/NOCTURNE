# NOCTURNE 2.1.0 — Final test report

| Check | Result |
|---|---|
| `npm ci` | **FAILED / not usable** — registry unreachable (ENOTFOUND); packages not installed |
| `npm run typecheck` | **NOT RUN** (needs installed packages). Substitute: `tsc --strict --noUnusedLocals` on `lyricsLibrary.ts` + `recovery210.test.ts` only — clean apart from the missing type declarations of my local `vitest` stand-in |
| ESLint | **NOT RUN** |
| Vitest (real) | **NOT RUN** |
| Production build (`vite build`) | **NOT RUN** |
| `npm audit` | **NOT RUN** (needs network) |
| Electron runtime / IPC / a11y smoke | **NOT RUN** (no Electron binary) |
| Stand-in runner (`tsx --test` with a throwaway `vitest` shim) | `recovery210` 21/21, `recoveryUi210` 6/6, `escape205` 8/8, `library192` 11/11, `library201` 13/13 |
| Tests the stand-in could not run | `stabilization202`, `release203`, `release204` (partly): the shim lacks `it.each`, fake timers and async-test handling. These were **not run**; they are not known to fail or pass under real Vitest. |
| All other existing test files (~590 tests in 2.0.5) | **NOT RUN** |

**Therefore: the full suite has not been run on 2.1.0.** Run `npm ci && npm run typecheck && npm run lint && npm test && npm run build` first on a networked machine; failures in the new UI files are plausible because they were not type-checked.
