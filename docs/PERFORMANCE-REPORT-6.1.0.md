# NOCTURNE 6.1.0 Performance Report

**Date:** 2026-12-15

## 1. Renderer & Bundle Footprint

- `dist/index.html`: `0.70 kB` (`0.39 kB` gzip)
- `dist/assets/index-DT-YM4V6.css`: `10.19 kB` (`2.82 kB` gzip)
- `dist/assets/index-gzupfKWM.js` / `index-CEMzYeNZ.js`: `544.28 kB` (`194.66 kB` gzip)

## 2. Border Light & Constellation Animation Impact

- **Zero `shadowBlur` Overhead**: `FlowingBorderLight.tsx` renders corner nebula gradients and dual-pass translucent strokes (outer halo + inner core) instead of `ctx.shadowBlur`, eliminating per-frame CPU Gaussian blur passes. Verified under headless Xvfb software rendering (`--disable-gpu`) where the 30-second demo timeline completed on schedule (`33/33` checks passed in `smoke-electron.cjs`).
- **DPR Capping**: Border-light canvas backing store DPR is capped at `1.5` (`Math.min(1.5, window.devicePixelRatio || 1)`), preventing 4K/5K overdraw on high-DPI displays while remaining crisp.
- **Visibility & Reduced-Motion Throttling**: Skips drawing when `document.hidden` is true, and halts the `requestAnimationFrame` loop completely when `prefers-reduced-motion: reduce` is active or `borderGlowEnabled` is `false`.
- **Non-Blocking React Architecture**: Both `ConstellationCanvas` and `FlowingBorderLight` run in isolated `requestAnimationFrame` loops outside React state reconciliation (zero per-frame React re-renders).

## 3. NLP Language Evaluation Latency

- `[EVAL-500]` (1,040 multilingual samples): `423.3 ms` total (`0.407 ms/sample`).
