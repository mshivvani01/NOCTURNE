import { useEffect, useRef } from 'react';
import { pushEscapeLayer } from '../services/escapeLayers';

/** While `active`, Escape is first offered to `onEscape`; return true from it when a nested step was dismissed. */
export function useEscapeLayer(active: boolean, onEscape: () => boolean): void {
  const ref = useRef(onEscape);
  ref.current = onEscape;
  useEffect(() => {
    if (!active) return;
    return pushEscapeLayer(() => ref.current());
  }, [active]);
}
