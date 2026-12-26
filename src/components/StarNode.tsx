/**
 * Accessible DOM mirror of a revealed star. The visible star is drawn on the canvas for
 * performance; this keeps the words available to screen readers without extra rendering cost.
 */
export function StarNode({ text }: { text: string }) {
  return <li>{text}</li>;
}
