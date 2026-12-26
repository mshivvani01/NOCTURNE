import type { MediaMetadataProvider, MediaWireState } from '../../types/media';

type Bridge = Pick<NonNullable<Window['nocturne']>, 'getMediaState' | 'onMediaState'>;

/** True when the value is a structurally valid wire state (the main process already sanitised it). */
function isWire(v: unknown): v is MediaWireState {
  return typeof v === 'object' && v !== null && ((v as { provider?: unknown }).provider === 'available' || (v as { provider?: unknown }).provider === 'unavailable');
}

/** Reads media metadata from the restricted preload bridge. Without the bridge (plain browser) it reports "unavailable". */
export function createIpcMediaProvider(bridge: Bridge | undefined = typeof window !== 'undefined' ? window.nocturne : undefined): MediaMetadataProvider {
  return {
    id: 'windows-smtc',
    subscribe(listener) {
      if (!bridge || typeof bridge.onMediaState !== 'function') {
        queueMicrotask(() => listener({ provider: 'unavailable', reason: 'unsupported-platform', session: false }));
        return () => undefined;
      }
      let active = true;
      let gotLive = false;
      const off = bridge.onMediaState((s) => {
        if (!active || !isWire(s)) return;
        gotLive = true;
        listener(s);
      });
      void bridge
        .getMediaState()
        .then((s) => {
          if (active && !gotLive && isWire(s)) listener(s);
        })
        .catch(() => undefined);
      return () => {
        active = false;
        off();
      };
    },
  };
}
