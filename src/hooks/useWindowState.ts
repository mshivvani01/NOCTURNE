import { useEffect, useState } from 'react';

/** Mirrors the real window's maximized/restored state (main process is the source of truth). */
export function useWindowMaximized(): boolean {
  const [maximized, setMaximized] = useState(false);
  useEffect(() => {
    const api = window.nocturne;
    if (!api) return;
    let alive = true;
    api.getWindowState().then(
      (s) => {
        if (alive && s && typeof s.maximized === 'boolean') setMaximized(s.maximized);
      },
      () => undefined,
    );
    const off = api.onWindowState((s) => setMaximized(s.maximized));
    return () => {
      alive = false;
      off();
    };
  }, []);
  return maximized;
}
