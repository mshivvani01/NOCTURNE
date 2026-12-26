# Constellation engine (1.9.0)
1.8's engine already provides: stars per word, active-word emphasis with glow, fading trail, three faint upcoming-word ghosts, scene-by-scene display for long songs, deterministic dust, label sprite cache, DPR handling (1-2.5), debounced relayout, idle FPS reduction, visibility pause.
**1.9 changes:**
- **Stable layout:** in music mode the layout seed is an FNV-1a hash of the scene's words (`layoutSeedFor`), so the same track gives the same shape every time; advancing playback never relayouts. Demo mode keeps its random reshuffle.
- **Reduced motion:** `setReducedMotion` disables twinkle, dust shimmer and the scene fade-in; the canvas follows `prefers-reduced-motion` live and removes its listener on cleanup.
- Sync health surfaced in the status line.
**Not done:** parallax depth, new glow/pulse effects, a dedicated loading transition between tracks (the existing fade/clear behaviour is unchanged), measured performance on Windows. Rendering cost was not profiled here.
