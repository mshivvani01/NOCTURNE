import { useEffect, useState } from 'react';
import { ConstellationEngine } from '../engine/constellationEngine';

/** Owns a single ConstellationEngine for the lifetime of the component. */
export function useConstellation(): ConstellationEngine {
  const [engine] = useState(() => new ConstellationEngine());
  useEffect(() => () => engine.reset(false), [engine]);
  return engine;
}
