/**
 * Escape layers (2.0.5). Panels with nested steps (an inline delete confirmation, an edit form, a duplicate-resolution
 * view) register a handler here. App.tsx asks the stack first: the top-most layer that is open consumes Escape, so one
 * press dismisses one thing (the confirmation) instead of closing the whole panel and losing the user's place.
 * Pure module: no DOM, no timers.
 */
export type EscapeLayer = () => boolean;

const stack: EscapeLayer[] = [];

/** Registers a layer on top of the stack. Returns the function that removes exactly that layer. */
export function pushEscapeLayer(layer: EscapeLayer): () => void {
  stack.push(layer);
  return () => {
    const i = stack.lastIndexOf(layer);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** Offers Escape to the layers, top first. Returns true when one of them consumed it. */
export function dispatchEscape(): boolean {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i]!()) return true;
  }
  return false;
}

export function escapeLayerCount(): number {
  return stack.length;
}
