# NOCTURNE 6.1.0 Release Notes — Visual Polish, Flowing Border Light & Cinematic Experience

**Release Date:** 2026-12-15  
**Baseline:** NOCTURNE 6.0.0  
**Packaging Status:** Built and verified on Linux x64 (`NOCTURNE-Setup-6.1.0.exe`, `NOCTURNE-6.1.0-Portable.exe`); live Windows 10/11 + Spotify Desktop SMTC acceptance remains pending on a real Windows host.

## 1. Visual Changelog (6.0.0 -> 6.1.0)

1. **Animated Flowing Screen-Border Light (`src/components/FlowingBorderLight.tsx`)**
   - Added a dedicated full-viewport `<canvas className="border-light-canvas">` overlay (`pointer-events: none; z-index: 2`).
   - Continuous dual-direction perimeter energy streams (two clockwise purple/blue-white streams and one counter-clockwise celestial-blue stream) smoothly traverse the screen boundary without distracting from center-stage lyrics.
   - Cosmic purple (`#af92ff`), celestial blue (`#60a5fa`), and soft-white (`#f8f5ff`) palette matching NOCTURNE's night-sky theme.
2. **Corner-Focused Margin Architecture**
   - All four corners (top-left, top-right, bottom-left, bottom-right) feature radial nebula anchor clusters and sculpted curved corner margin brackets (`arcTo` rounded-corner paths).
   - Flowing streams dynamically brighten (`turnBoost`) and widen slightly as they round each corner, making the corners feel alive while keeping straight edges lighter and subtler.
3. **Constellation & Lyric Readability Polish (`src/engine/constellationEngine.ts`)**
   - Added subtle off-center cosmic purple/blue radial nebula background ambience (`drawNebula`) over the `#020206` deep-space canvas.
   - Enhanced star glow sprites with a soft celestial-blue outer rim and raised active-word label contrast (`#faf7ff` with `rgba(188, 158, 255, 0.75)` shadow).
   - Added a soft additive halo behind the active sung word and richer constellation line glow.
4. **Refined Glassmorphic NowPlaying Panel & Fullscreen Cinematic Mode**
   - Refined `.nowplaying` panel (`src/styles/constellation.css`) with subtle `backdrop-filter: blur(10px)` and soft lavender border (`rgba(176, 152, 255, 0.14)`).
   - Added **Cinematic mode** (`cinematic-idle` class when playing and pointer is idle) to gently soften UI chrome opacity without hiding controls or breaking layout.
   - Added `F11` fullscreen toggle in `src/App.tsx` (preserving the exact 17-key `window.nocturne` preload API surface).

## 2. Border-Light Implementation Details

- **Perimeter Parameterization (`samplePerimeter`)**: Maps normalized `t ∈ [0, 1)` smoothly across straight edges and quarter-circle corner arcs, returning `(x, y, cornerBoost)` where `cornerBoost = sin(arcProgress * π)` peaks at corner midpoints.
- **Dual-Pass Glow Rendering**: Uses additive (`globalCompositeOperation = 'lighter'`) dual-pass translucent strokes (wide soft outer halo + crisp inner core) and radial star-tip gradients, avoiding `ctx.shadowBlur` Gaussian blur overhead for smooth 60fps GPU/CPU performance.
- **Lifecycle & Accessibility**: Uses `ResizeObserver` for responsive DPR-capped (`<= 1.5`) backing store sizing, pauses rendering when `document.hidden` is true, and respects `prefers-reduced-motion: reduce` by rendering static corner margin glows and halting the animation loop.

## 3. New Settings Added (`src/services/settings.ts`, `src/components/SettingsPanel.tsx`)

All settings are persisted in `localStorage` under `nocturne.settings.v1` with strict type/enum sanitization:
- **`borderGlowEnabled`** (`boolean`, default: `true`): Toggle animated flowing border light on/off.
- **`borderIntensity`** (`'low' | 'medium' | 'high'`, default: `'medium'`): Controls overall glow opacity and stream luminance.
- **`borderSpeed`** (`'slow' | 'normal' | 'fast'`, default: `'normal'`): Controls perimeter revolution speed (`0.045`, `0.082`, `0.14` revolutions/sec).
- **`cornerEmphasis`** (`'subtle' | 'standard' | 'strong'`, default: `'standard'`): Scales corner nebula cluster radius, corner arc brightness, and corner-turn boost.
- **`cinematicMode`** (`boolean`, default: `false`): Softens window/panel chrome during idle playback; also supports `F11` fullscreen toggle.
