# Test report (2.0.0) - READ FIRST

**The real toolchain was NOT run.** The sandbox had no npm registry access; `node_modules` contains empty package shells (no React, Vitest, Electron or type packages).

| Command | Result |
|---|---|
| `npm ci` | not run / cannot succeed offline |
| `npm run typecheck` | **not run** |
| `npm run lint` | **not run** |
| `npm test` (real Vitest) | **not run** |
| `npm run build`, `audit:prod`, Electron smoke, packaging | **not run** |

## What was run
- 33 new tests under a throw-away mini-runner (describe/it/expect subset written for this sandbox; **not Vitest, not shipped**): `library192` 11, `libraryView20` 9, `diagnostics20` 5, `libraryBackup20` 8 - all passed. Log: `docs/test-logs-2.0/04-new-tests-mini-runner.log`. The runner supports only the matchers those tests use.
- Partial strict typecheck (global TypeScript 6.0.3; project pins ^5.6) of `lyricsLibrary.ts`, `libraryView.ts`, `diagnosticsReport.ts`, `libraryBackup.ts`: 0 errors. Log: `docs/test-logs-2.0/02-typecheck-partial.log`.
- Syntax-only check (esbuild transform) of `LibraryPanel.tsx`, `DiagnosticsPanel.tsx`, `SettingsPanel.tsx`, `App.tsx`, `main.ts`, `preload.ts`: parse OK. **This is not a type check.**
- A script re-applied the assertions of `security.test.ts` mechanically to the edited `main.ts`/`preload.ts`: 13 handlers all validate sender + payload, 4 sends / 9 invokes / 2 subscriptions, API key list as updated.

## Not run / unverified
The 441 pre-existing tests (incl. the edited `security.test.ts`), React screens (never rendered), the new IPC handlers (never executed), clipboard copy, native dialogs, anything on Windows.
Residual risk: type errors in the unchecked TSX/`main.ts`, lint violations, a failing pre-existing test. Run `npm ci && npm run typecheck && npm run lint && npm test && npm run build` before trusting this tree.
