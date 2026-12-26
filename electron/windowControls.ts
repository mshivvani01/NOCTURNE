/**
 * Window actions for the custom title bar. Pure (no Electron import): it works against a minimal
 * `WindowLike`, so every action and the state synchronisation can be unit-tested on any platform.
 */
import type { WindowState } from './security';

export interface WindowLike {
  isDestroyed(): boolean;
  isMaximized(): boolean;
  isMinimized(): boolean;
  maximize(): void;
  unmaximize(): void;
  minimize(): void;
  on(event: 'maximize' | 'unmaximize', listener: () => void): unknown;
  removeListener(event: 'maximize' | 'unmaximize', listener: () => void): unknown;
}

export interface WindowControls {
  minimize(): void;
  /** Maximizes a normal window, restores a maximized one. */
  toggleMaximize(): void;
  getState(): WindowState;
  /** Calls `send` with the new state whenever the window is maximized or restored. Returns an unsubscribe. */
  watchState(send: (state: WindowState) => void): () => void;
}

export function createWindowControls(win: WindowLike): WindowControls {
  const alive = (): boolean => !win.isDestroyed();
  const getState = (): WindowState => ({ maximized: alive() && win.isMaximized() });
  return {
    minimize() {
      if (alive() && !win.isMinimized()) win.minimize();
    },
    toggleMaximize() {
      if (!alive()) return;
      if (win.isMaximized()) win.unmaximize();
      else win.maximize();
    },
    getState,
    watchState(send) {
      const emit = (): void => {
        if (alive()) send(getState());
      };
      win.on('maximize', emit);
      win.on('unmaximize', emit);
      return () => {
        win.removeListener('maximize', emit);
        win.removeListener('unmaximize', emit);
      };
    },
  };
}
