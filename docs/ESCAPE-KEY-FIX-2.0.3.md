# Escape-key fix (2.0.3)

## Defect (confirmed in source)
`electron/main.ts` (2.0.2) called `armForceQuit()` on every Escape `before-input-event`. That timer (2.5 s) was never cancelled. The renderer's Escape handler (`src/App.tsx`) closes Import, Diagnostics, Library or Settings first and only fades out and closes the app when none is open. Result: Escape to close a panel started a timer that killed the whole app 2.5 s later.

## Event flow (now)
Keyboard -> main `before-input-event` arms the guard (ignores auto-repeat) -> renderer keydown handler -> if a panel was open: closes it and calls `window.nocturne.notifyEscapeHandled()` -> preload `ipcRenderer.send('nocturne:escape-handled')` -> main (sender/frame/URL validated, empty payload) -> `guard.handled()` cancels the timer.
If no panel was open the renderer fades out and sends `nocturne:close-request`; the guard's separate close timer ensures shutdown. A hung renderer (`unresponsive`) arms its own timer, cancelled on `responsive`.

## Guarantees (`electron/escapeGuard.ts`, pure and unit-tested)
One timer per kind (repeat presses never stack); handled-Escape cancels only the Escape timer, never a genuine close; `dispose()` on window close clears all timers; a new window gets a fresh guard (reopen). Escape was not disabled anywhere.

## Evidence
`src/__tests__/release203.test.ts` (fake timers): no panel, settings/import/diagnostics/library, repeated presses, continue-after-close, genuine close, hung/recovered renderer, dispose + reopen, source wiring. Linux/Xvfb smoke: "Escape exits with code 0" passes (no-panel case). **Not tested in a real Electron window: Escape with a panel open (covered only by unit tests of the guard + wiring checks); not tested on Windows.**
