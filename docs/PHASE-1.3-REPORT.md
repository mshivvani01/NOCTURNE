# NOCTURNE Phase 1.3 — Constellation quality, security and release hardening

Version **1.3.0** (package.json and package-lock.json synchronised).

**Verdict:** the constellation engine, tests, dependency tree and fuse configuration are verified (on Linux). The project is **still not fully release-verified**: no Windows machine was available, so the Windows NSIS installer was **not built** and nothing was tested on Windows. Nothing below claims otherwise.

Environment: Linux container, Node 22.23.5, npm 10.9.9 (lockfile resolved with npm 11.21.3, see §4), Electron 45.5.0 / Chromium 156, Xvfb with software rendering (`--disable-gpu`, `--no-sandbox` because the container runs as root).

---

## 0. Correction to the Phase 1.2 numbers
Phase 1.2 reported "3 line crossings at 40–60 words, 14 at 60 words, 3 label overlaps at 60 words". Those were **totals summed over 40 seeds** (and measured with a short, uniform test vocabulary and a looser definition of overlap), not per layout. Phase 1.3 uses a stricter, shared definition (below) and a realistic vocabulary of 1–13 letter words, which exposed problems Phase 1.2 did not measure at all — chiefly **lines running through labels**, 28 over 10 layouts at 60 words and 89 at 100 words. The "before" numbers below are the Phase 1.2 engine measured with the new metrics.

## 1. Constellation layout engine
### What changed (no redesign: same organic growth model, same public API)
- `geometry.ts` (new): pure geometry helpers; segment/rectangle test rewritten allocation-free.
- `layoutMetrics.ts` (new): **one definition of every quality rule, used by both the optimiser and the tests**: crossing, label/label gap (4 px), star inside a label (8 px), line through a label, line within 20 px of an unrelated star, canvas edge margins (labels 8 px, stars 24 px), close-button reserved area, hard minimum star spacing (`max(44 px, 2 × font)`).
- `positioningEngine.ts`:
  - candidate scoring now enforces all of those rules (star vs earlier labels, lines vs earlier labels, stars near earlier lines, reserved area);
  - a **free-space sampler** (finds roomy spots anywhere on the canvas and links them to the nearest earlier star) kicks in when the wandering path is cornered, instead of accepting a crossing;
  - a **local-search repair pass** moves/relabels/re-links only the offending stars, accepting a change only if the cost of everything touching that star drops;
  - several deterministic **attempts** (2 / 4 / 3 / 1 by word count) are made and the best is kept; stops early when clean;
  - link length is capped (≈2.6 × step) to keep the constellation look.
- Typography: `fontSizeFor` has a **14 px floor** and still gives 21 px for 100 words at 1080p. Font size is **not** used to hide collisions.
- `closeButtonReservedRect` is 140×110 px at the top-right; a unit test parses `constellation.css` and fails if the real button ever leaves that area.

### Results (10 seeds each; "clean" = zero violations of any kind; realistic vocabulary; estimated text widths)
| Case | Before (Phase 1.2 engine) | After |
|---|---|---|
| 1920×1080, 60 words | 2/10 clean; 2 crossings, 3 label-in-star, 28 line-through-label, 1 spacing | **10/10 clean**, avg 42 ms (was 223 ms) |
| 1920×1080, 100 words | 0/10 clean; 11 crossings, 9 label overlaps, 23 label-in-star, 89 line-through-label | **9/10 clean**; the 1 violation is one line grazing a label; avg 134 ms, worst 320 ms (was 818 / 1270 ms) |
| 1280×720, 100 words | 0/10; 19 crossings, 14 reserved-area, 4 edge | **10/10 clean**, avg 200 ms |
| 2560×1080, 100 words | 0/10; 8 crossings | **10/10 clean**, avg 78 ms |
| 1024×768, 100 words (font floor 14.9 px) | 0/10; 31 crossings, 46 edge, 47 spacing | **2/10 clean**; 0 crossings, 0 overlaps, 0 edge; residual 13 line-through-label + 4 line-near-star over 10 layouts; avg 918 ms |
| 800×1200, 100 words | 0/10; 16 crossings, 12 overlaps | **5/10 clean**; residual 4 + 2 soft contacts; avg 478 ms |
| 7, 20, 40 words, all five sizes | mostly clean | **all clean** |

Across every configuration of the sweep the new engine produced **zero crossings, zero label overlaps, zero label-covering-star, zero spacing, zero edge and zero close-button violations**. The only residuals are the minor soft contacts above in the two densest windows.

Shape check (12 seeds, 1920×1080): mean link length, turning angle (≈28–34°) and branch ratio (15–30 %) match the old engine; canvas coverage is the same or better (vertical 54→70 % at 60 words). Max link length 245–320 px (old 195–300 px). No test asserts "organic-ness" beyond coverage and link-length bounds; that part was judged by comparing statistics and by looking at screenshots (a 114-word layout rendered by the real app was inspected: legible, no visible crossings).

### Limits that remain (not hidden)
- **Best-effort above ~110 words.** 150 words at 1080p: ~0.8 s, ~5 minor soft contacts, still 0 crossings/overlaps; 200 words: ~1.7 s, ~24 contacts and 2 label overlaps. Layout is synchronous on the UI thread; for a whole song, Phase 2 should split lyrics into phrases/stanzas of ≤ 60–100 words per constellation.
- **Very small windows** (≤480 px wide) cannot hold 12–30 labels at the 14 px floor; they are best-effort. The app is full-screen, so this is not a target.
- **1024×768 with 100 words takes ~0.9 s** to lay out (up to ~1.1 s) because every attempt runs; this happens at loop restart while the screen is faded out, but it can still make that frame stutter on a slow machine.
- Real label widths come from the canvas `measureText` at runtime; the benchmarks/tests use the estimator (`0.72 em/char + 6`), which is somewhat pessimistic. Layouts with real fonts were only inspected visually, not measured.
- Layout was not moved to a Web Worker (CSP / file:// worker loading was judged riskier than the gain).

## 2. Performance
Method: `scripts/perf-harness.cjs` runs the **dev** app (Vite dev server) at 1920×1080 under Xvfb **software rendering**, plays the 114-word stress sequence at 3× speed, and measures (a) JS time per drawn frame (rAF callbacks that cleared the canvas — skipped idle ticks are not counted) and (b) CPU of all Electron processes. Single runs, one machine, so differences of ≈10 CPU points are within noise. Numbers are **not** representative of a GPU-accelerated Windows machine; only relative comparisons are meaningful.

| | Before (new layout, old renderer) | After (final) |
|---|---|---|
| Revealing: draws/s | 59.8 | 57.8 |
| Revealing: JS ms/frame mean / p95 | 2.47 / 4.3 | 1.94 / 3.7 |
| Revealing: total CPU (% of one core) | 60.2 | 44.3 |
| **Settled/idle: draws/s** | 29.9 | **15** |
| Settled: JS ms/frame mean / p95 | 0.90 / 1.4 | 0.74 / 1.1 |
| **Settled: total CPU (% of one core)** | **46.3** | **19.6** |
(The intermediate build at 30 idle fps measured 38.5 %; halving the rate to 15 fps is what produced the large idle drop.) The reveal-phase gain is modest and within noise; one final settled run also showed a single 11.8 ms outlier frame, so "no spikes" is **not** claimed.

Changes:
- **Idle rate 30 → 15 fps** once everything has settled (only the very slow, low-amplitude twinkle remains). Raster work, not JS, dominated idle cost (JS was < 1 ms/frame, yet ~39 % CPU), so frame rate is the lever.
- **Label bitmaps**: one shared bitmap per distinct word (lyrics repeat words), referenced per star — no per-frame string key construction/allocation; **pre-warmed** one per frame in idle time so a reveal never builds a bitmap mid-animation; drawn on **whole device pixels** (crisper text).
- **Dust** is stored normalised and drawn from a fixed pool, so resizing no longer rebuilds/reallocates particles.
- **Resize**: removed the redundant `window` resize listener (ResizeObserver already covers it); a burst of resize events produces exactly one relayout after the debounce (tested); identical sizes are no-ops (tested).
- **Layout**: allocation-free geometry in the hot path, early-exit scoring; 60 words 223→42 ms, 100 words 818→134 ms (1080p).
- Evaluated and **rejected**: caching lines/labels in full-screen offscreen layers (≈8–33 MB per layer, and in software raster a full-screen blit costs about as much as the 100 small sprites it replaces); Web Worker layout (see above).

## 3. Electron security (Electron 45.5.0, tested on **production packages**)
`electron-builder --linux --dir` and `--win --dir` packages were built and inspected with `@electron/fuses` (`scripts/verify-fuses.cjs`, which also reads the Windows `.exe`). Hardened fuses block Playwright/inspector attachment, so the packaged Linux app was tested **externally**: real process, X11 screenshot, real Escape key (`scripts/smoke-packaged.sh`).

| Fuse | Shipped state | Evidence |
|---|---|---|
| `RunAsNode`, `EnableNodeOptionsEnvironmentVariable`, `EnableNodeCliInspectArguments` | disabled | present in Windows `.exe` and Linux binary (verify-fuses PASS) |
| **`OnlyLoadAppFromAsar`** (the "enableOnlyLoadAppFromAsar" fuse) | **enabled** (already was) | Controlled test: with `app.asar` removed and a loose `app/main.js` present, fuse **OFF → the loose code executed**; fuse **ON → refused**. Packaged app runs, shows the constellation and closes on Escape. |
| **`EnableEmbeddedAsarIntegrityValidation`** | **left disabled** | Enabled in a test package: app starts normally, but a **modified `app.asar` (content byte and header byte) still started** on Linux — the fuse is **not enforced on Linux**, so its effect on the Windows package **cannot be verified here**. electron-builder does write the integrity digest into `NOCTURNE.exe` (log: "updating asar integrity executable resource"), so it is plausible on Windows, but per the "don't enable untested" rule it is **not** enabled. Opt-in build: `npm run dist:hardened`; to accept it, install on Windows, confirm launch, then flip one byte in `resources\app.asar` and confirm the app refuses to start. |
| `GrantFileProtocolExtraPrivileges` | **must stay enabled** | Disabled in a test package: the app did not start / rendered nothing. The app loads from `file://`. |
| `EnableCookieEncryption` | disabled | Enabled in a test package: app ran fine, but the app stores no cookies, so there is no benefit and it adds an untested Windows (DPAPI) path. |

Other observations: the asar holds only `dist`, `dist-electron`, `build/icon.png`, `package.json` — plus 602 `node_modules` entries (React etc.), which are **redundant** because Vite bundles them; moving `react`/`react-dom`/`framer-motion` to devDependencies (or excluding `node_modules` in `files`) would shrink the installer. Not done (scope; needs its own packaging test). No autostart code exists (grep + existing unit test), and the runtime login-item setting is false. Existing security tests (sandbox, contextIsolation, CSP, navigation blocking) still pass.

## 4. Dependency audit
| | Phase 1.2 | Phase 1.3 |
|---|---|---|
| Total advisories | 12 (9 moderate, 1 high, **2 critical**) | **6 (all moderate)** |
| **Production** dependencies (`npm audit --omit=dev`) | 0 | **0** |

Upgrades (all devDependencies, all within the existing `engines.node >=22.12`): `vite 5.4 → 7.3.8` (clears esbuild dev-server and path-traversal/launch-editor advisories), `vitest 2.1 → 4.1.12` (clears the 2 critical `tinypool` and the `@vitest/mocker` advisories), `@vitejs/plugin-react 4 → 5.2`. Typecheck, 92 tests and the build pass unchanged on the new toolchain. `electron` 45.5.0 and `electron-builder` 26.18.0 are already the latest.

Remaining 6 (one root cause): `minimatch` ReDoS (GHSA-g3hv-75wg-m249, fixed in 11.0.1) in electron-builder's tree (`@electron/universal`, `app-builder-lib`, `dmg-builder`, `electron-builder-squirrel-windows`, `electron-builder`). **Direct:** electron-builder; the rest transitive. **Dev/build-time only, not shipped, and exposed only to glob patterns from our own config.** No fix is available without forcing a major `minimatch` override into electron-builder's pinned tree, which was not attempted. `npm audit fix --force` would *downgrade* electron-builder to 24.x — do not run it.

Tooling note: npm 10.9.9 crashes (`Cannot read properties of null (reading 'edgesOut')`) when resolving a tree containing Vitest 4 (same crash seen in Phase 1.1); bisected to Vitest 4; npm 11 resolves it. The lockfile was generated with npm 11; `npm ci` with npm 10 works (verified). Anyone changing dependencies should use `npx npm@11`.

## 5. Automated tests: 44 → **92** (7 files, all passing)
New: `layoutMetrics.test.ts` (12: label collision detection incl. exact gap, line-crossing detection incl. shared endpoints, star near line, edge boundary, close-button area incl. a CSS-parsing test, star spacing), `layoutQuality.test.ts` (24: 7/20/40/60-word layouts over 12 seeds each must be perfectly clean; 100 words at 1080p/720p/2560×1080; 150-word best-effort; 8 aspect ratios; edge margins; reserved area across sizes; determinism incl. interleaved layouts; font floor; robustness for empty/1/duplicate/over-long words/tiny canvases), `canvasResize.test.ts` (12: first-size layout, no-op on same size, burst → exactly one relayout, bounds while pending, 5 target sizes violation-free after relayout, flush no-op, reveal state preserved, DPR handling, reset behaviour). Tests are deterministic (fixed seeds, no timing assertions). Limits: the DOM-level `ConstellationCanvas` component (ResizeObserver wiring, real canvas bitmaps) has no unit test — there is no DOM test environment in the project; it was exercised only through the real app runs below. The 100-word 1080p test tolerates ≤3 soft contacts over 12 seeds (measured: 1).

## 6. Release verification (this environment, clean state)
| Step | Result |
|---|---|
| `npm ci` (node_modules deleted first) | PASS (npm 10.9.9) |
| `npm run typecheck` | PASS |
| `npm test` | PASS — 92/92 |
| `npm run build` | PASS — JS 286.7 kB (95.4 kB gz) |
| Electron 45.5.0 runtime (Linux) | PASS — electron 45.5.0, Chromium 156, app 1.3.0, `openAtLogin` false, contextIsolated renderer without Node, external fetch blocked, Escape → exit 0, × button → exit 0 |
| Word timings, real app | PASS — 29 words observed: 600 ms within lines (597–617), 800 ms before "tonight", 1398–1601 ms between lines (first interval 513 ms is a probe-attach artefact, as in 1.2) |
| Production packages | `--linux --dir` and `--win --dir` built; fuses verified on both; packaged Linux app runs, shows the constellation (X11 screenshot), closes on a real Escape key |
| **Windows x64 NSIS installer** | **NOT GENERATED** (NSIS stage needs Windows/Wine) |
| **Windows install / launch / full-screen / Escape / × / uninstall / relaunch / no-autostart in registry** | **NOT RUN** — use `scripts\verify-windows.ps1` on Windows after `npm run dist` |
| Animations | Visual: 114-word stress constellation (real app) and 28-word demo inspected; fade-out/replay cycle and GPU frame pacing **not** verified |

## 7. Remaining limitations / follow-ups
1. Windows installer + all Windows checks (step 6 above) still outstanding; run `npm run dist`, `npm run verify:fuses`, `scripts\verify-windows.ps1`.
2. Embedded ASAR integrity fuse: decide after a Windows tamper test (§3).
3. 6 moderate dev-only advisories (minimatch in electron-builder), accepted and documented.
4. Dense small windows / >110 words are best-effort (§1); Phase 2 should chunk long lyrics.
5. Performance numbers are software-rendered, single-run; re-measure on target hardware.
6. Redundant `node_modules` inside the asar (§3).
7. The dev panel overlays the bottom-left in dev mode only (F2 hides it); the layout engine does not reserve space for it.
8. Probe scripts (`verify-runtime`, `smoke-*`, `perf-harness`) need Playwright installed separately; `scripts/bench/*` run through `npx vite-node`.
9. No Spotify integration was added.
