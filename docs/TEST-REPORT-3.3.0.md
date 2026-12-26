# Test report, 3.3.0

## Read this first
**The real test toolchain was not available.** The authoring sandbox had no network and an incomplete npm cache, so `npm ci` failed and Vitest, ESLint, Vite, Electron and the `@types/*` packages were not installed. Therefore, for 3.3.0:

| Required command | Result |
|---|---|
| `npm ci` | NOT RUN (failed: no network, cache incomplete) |
| `npm run typecheck` | NOT RUN |
| `npm run lint` | NOT RUN |
| `npm test` (Vitest) | **NOT RUN** |
| `npm run build` | NOT RUN |
| `npm audit --omit=dev` | NOT RUN |
| Windows acceptance harness | BLOCKED (no Windows) |

**Do not treat anything below as a Vitest result.** Run the five npm commands yourself before relying on this release.

## What was run instead (clearly NOT Vitest)
1. **Partial strict `tsc`** (`strict`, `noUnusedLocals`, `noUnusedParameters`, no `@types`, small shims for Node globals) over `electron/lyrics/**`, `src/services/lyrics/*`, `src/providers/lyrics/*`, `nowPlayingView.ts`, `musicSession.ts`, `src/services/timeline/*`: **0 errors**, before and after the changes. React components (`SettingsPanel.tsx`, `NowPlaying.tsx`) and everything importing React/Electron were **not** type-checked.
2. **A throwaway shim implementing a subset of the Vitest API** (describe/it/expect with ~20 matchers; no `vi`, no `expect.any`, no `toBeDefined`) executed through ts-node. It was validated first against the untouched 3.2.0 baseline. Final run of the 3.3.0 tree: 49 test files were attempted; **33 ran** (the other 16 use APIs the shim lacks, or Electron/DOM: not run); of the 33, every failure also fails identically on the 3.2.0 baseline and is a shim limitation (`expect.any`, `toBeDefined`, `vi.fn`): `helperProcess310`, `media`, `recovery210`, `windowControls`.
3. **Baseline-vs-modified comparison** exposed three regressions that were then handled: one genuine adapter regression (fixed), two stale pins for behaviour this release intentionally changes (`automatic320` Musixmatch `ready` -> `obligations-pending`; `release320`/`release310` version pins relaxed).

## New tests (written for Vitest; executed only under the shim)
- `provider330.test.ts` (26): obligation gate (config alone cannot activate Musixmatch; zero requests while gated), Musixmatch `restricted`/copyright/backlink handling, wire sanitisation, provider health (incl. cancellation not counted), credit through the real chain MusicSession -> resolver -> cache -> IPC bridge -> LyricsService -> view.
- `matching330.test.ts` (18): acceptance/rejection matrix incl. feat., remaster, explicit, live, acoustic, remix, cover, sped-up, parts, duplicates, album tie-break (the case that exposed the matcher defect).
- `release330.test.ts` (7): exact version pin, User-Agent drift, docs present, no acceptance overclaim, no committed key, registry gate present.
- Mutation checks on `provider330`: four deliberate code breakages (count cancellations as failures; drop credit; remove gate; ignore `restricted`) each made the intended tests fail.

## Not covered by any run in this work
Renderer lifecycle, constellation animation lifecycle, helper process cleanup, IPC security of non-lyrics channels, one-hour playback, 20 track changes, seeking/pause stress on a real player, offline transitions on a real network, malformed-LRC fuzzing beyond existing tests, installer, Windows, Spotify. Existing 3.2.0 tests for several of these exist in the repository but were not (all) executable here.
