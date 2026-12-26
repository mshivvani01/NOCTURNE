# Defect matrix and status (2.0.1)
| Feature | Status |
|---|---|
| Library: search, filters, preview, delete+confirm | Implemented, unverified (UI never rendered) |
| Library: duplicate resolution | Implemented (logic tested; UI unverified) |
| Library: metadata editing | Implemented (logic tested; UI unverified) |
| Library: replace / re-import | Implemented via the existing import flow (same title+artist+album replaces); Undo restores old lyrics; unverified |
| Library: backup / restore (merge-only), corruption backup, one-step undo | Logic tested; IPC + UI unverified |
| Library: atomic writes | **Partial**: one `localStorage` value written in a single call, plus a previous-state snapshot; no temp-file/rename (not a file store) |
| Diagnostics: media, clock, lyrics, providers | Implemented, unverified; matching confidence and last provider request result still "unavailable" (not retained by the code) |
| Diagnostics: FPS, visible words, particles | Implemented (real measurement in the render loop); never run |
| Diagnostics: refresh / clear / copy / export redacted | Implemented; IPC and clipboard unverified |
| SMTC (Spotify-only selection, helper lifecycle), playback clock, timeline | Unchanged from 1.9.1: implemented, tested only with simulated inputs; **Windows verification blocked** |
| Online lyrics providers | Dormant by design; no permission/credentials; not operational |
| Real toolchain, installer, Windows tests, 60 FPS claim | **Blocked / not done** |
| Constellation polish | **Not changed** this release (no visual verification possible) |
Scorecard: not scored. Nothing in this release is verified on the real toolchain or on Windows, so no category can honestly receive a verified score. External blockers (provider permission, physical Windows) are separate from any percentage.
