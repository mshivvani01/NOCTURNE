/**
 * Escape-key safety net (2.0.3). Pure (no Electron import) so it is unit-testable on any platform.
 *
 * Background: the renderer handles Escape itself (close the top panel, or fade out and request close). The main
 * process only arms a watchdog in case the renderer is hung. In 2.0.2 that watchdog was never cancelled, so pressing
 * Escape to close the Settings / Import / Library / Diagnostics panel force-quit the whole app 2.5 s later.
 *
 * Contract:
 *  - keyPressed():  arms a single watchdog (repeat presses never create a second timer).
 *  - handled():     the renderer consumed Escape (e.g. closed a panel); the watchdog is cancelled.
 *  - closeRequested(): a genuine close; arms the shutdown timer (independent of Escape cancellation).
 *  - dispose():     clears everything (window closed / app quitting).
 */
export interface GuardTimers {
  set(fn: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

export const defaultTimers: GuardTimers = {
  set: (fn, ms) => {
    const t = setTimeout(fn, ms);
    (t as { unref?: () => void }).unref?.();
    return t;
  },
  clear: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
};

export interface EscapeGuard {
  keyPressed(): void;
  handled(): void;
  closeRequested(): void;
  /** Renderer reported hung / recovered. */
  unresponsive(): void;
  responsive(): void;
  dispose(): void;
  /** For tests / diagnostics. */
  pending(): { escape: boolean; close: boolean; hang: boolean };
}

export function createEscapeGuard(onForceQuit: () => void, delayMs: number, timers: GuardTimers = defaultTimers): EscapeGuard {
  let escape: unknown = null;
  let close: unknown = null;
  let hang: unknown = null;
  let disposed = false;

  const arm = (current: unknown, set: (h: unknown) => void): void => {
    if (disposed || current !== null) return;
    const handle = timers.set(() => {
      set(null);
      if (!disposed) onForceQuit();
    }, delayMs);
    set(handle);
  };
  const cancel = (current: unknown, set: (h: unknown) => void): void => {
    if (current !== null) timers.clear(current);
    set(null);
  };

  return {
    keyPressed: () => arm(escape, (h) => (escape = h)),
    handled: () => cancel(escape, (h) => (escape = h)),
    closeRequested: () => arm(close, (h) => (close = h)),
    unresponsive: () => arm(hang, (h) => (hang = h)),
    responsive: () => cancel(hang, (h) => (hang = h)),
    dispose() {
      cancel(escape, (h) => (escape = h));
      cancel(close, (h) => (close = h));
      cancel(hang, (h) => (hang = h));
      disposed = true;
    },
    pending: () => ({ escape: escape !== null, close: close !== null, hang: hang !== null }),
  };
}
