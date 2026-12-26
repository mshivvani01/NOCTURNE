# Test report (2.0.1) - READ FIRST

**The mission required the real toolchain. It could NOT be run:** the sandbox has no npm registry access and `node_modules` holds empty package shells (no React, Vitest, Electron, ESLint or type packages). `npm ci` cannot succeed here.

| Command | Result |
|---|---|
| `npm ci`, `npm run typecheck`, `npm run lint`, `npm test` (Vitest), `npm run build`, `npm run audit:prod`, Electron smoke tests, packaging | **NOT RUN** |

## What was run (and its limits)
- 55 tests in 6 files under a throw-away mini-runner (describe/it/expect subset; **not Vitest, not shipped**; it implements only the matchers these files use): library192 (11), libraryView20 (9), diagnostics20 (6), libraryBackup20 (8), library201 (13), frameMeter201 (8) - all passed. Log: `test-logs-2.0.1/04-new-tests-mini-runner.log`. This is development feedback, **not release evidence**.
- Strict partial typecheck (global TypeScript 6.0.3; project pins ^5.6) of `lyricsLibrary.ts`, `libraryView.ts`, `diagnosticsReport.ts`, `frameMeter.ts`, `libraryBackup.ts`, `diagnosticsExport.ts`: 0 errors (`test-logs-2.0.1/02-typecheck-partial.log`).
- Syntax-only parse (esbuild) of every edited TSX/Electron file: OK. **Not a type check.**
- A script re-applied the `security.test.ts` structural assertions to the edited `main.ts`/`preload.ts`: 14 handlers each validate sender and payload; 4 sends, 10 invokes, 2 subscriptions, no non-literal channels; bridge keys as listed in the test.

## NOT run
The ~441 pre-existing tests, the edited `security.test.ts` itself, React rendering of the new screens, the IPC handlers, native dialogs, clipboard, the render loop. Nothing on Windows.
Residual risk: type errors in unchecked TSX / `main.ts` / `ConstellationCanvas.tsx` / `constellationEngine.ts`, lint violations (including the react-hooks rule around the memoised values in `LibraryPanel.tsx`, which carries an eslint-disable block), a failing pre-existing test.
**Next step on a real machine:** `npm ci && npm run typecheck && npm run lint && npm test && npm run build && npm run audit:prod`, then `npm run dist`.
