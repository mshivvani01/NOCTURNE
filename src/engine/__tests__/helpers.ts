/** Original placeholder vocabulary with realistic length variety (1-12 letters) for layout benchmarks/tests. */
export const VOCAB = ['I','see','you','in','the','stars','tonight','soft','light','drifting','through','dark','every','wish','a','tiny','spark','quiet','silver','on','water','we','are','written','sky','slow','and','bright','far','away','hold','night','little','longer','under','hush','of','violet','moon','whole','learns','to','breathe','small','lanterns','wake','one','by','tracing','paths','cannot','name','river','pale','unfolds','across','silence','hills','shadow','carries','song','becomes','star','gentle','again','wide','endless','warm','wandering','midnight','remember','constellation','whispering','beneath','horizon','forever','shimmer','echoes','distant','luminous','heartbeat','travelling','crystal','velvet','ocean','meteor','dreaming','nowhere','together','stay','while','please','fading','golden','harbor','lullaby'];
export const wordsFor = (n: number, offset = 0): string[] => Array.from({ length: n }, (_, i) => VOCAB[(i * 7 + offset) % VOCAB.length]);

import { analyzeLayout } from '../layoutMetrics';
import { estimateTextWidth, fontSizeFor, layoutConstellation } from '../positioningEngine';
import type { LayoutNode } from '../../types/constellation';

export const layoutFor = (n: number, seed: number, width = 1920, height = 1080, words = wordsFor(n, seed)): LayoutNode[] =>
  layoutConstellation({ words, width, height, fontPx: fontSizeFor(width, height, n), measure: estimateTextWidth, seed });

export const metricsFor = (nodes: LayoutNode[], width: number, height: number, n = nodes.length) =>
  analyzeLayout(nodes, width, height, { fontPx: fontSizeFor(width, height, n) });

/** Synthetic node with a label box, for hand-built geometry tests. */
export const node = (x: number, y: number, parent: number | null, rect = { x: x - 20, y: y + 20, w: 40, h: 20 }): LayoutNode => ({
  x, y, size: 2, glow: 1, parent, side: 'below', rect,
});
