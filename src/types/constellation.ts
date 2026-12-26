export type LabelSide = 'above' | 'below' | 'left' | 'right';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StarConnection {
  /** Index of the star this one is connected to (null for the first star). */
  parentIndex: number | null;
  /** 0..1 line-draw progress. */
  progress: number;
}

export interface ConstellationStar {
  id: string;
  index: number;
  text: string;
  /** Normalised 0..1 coordinates. */
  x: number;
  y: number;
  /** Core radius in CSS pixels. */
  size: number;
  /** 0..1 glow intensity. */
  glow: number;
  visible: boolean;
  /** 0..1 emergence progress of the star itself. */
  progress: number;
  /** 0..1 label fade progress. */
  labelProgress: number;
  connection: StarConnection;
  labelSide: LabelSide;
  /** Label bounding box in CSS pixels (set by layout). */
  labelBox: Rect;
  twinklePhase: number;
  twinkleSpeed: number;
}

export interface LayoutNode {
  x: number;
  y: number;
  size: number;
  glow: number;
  parent: number | null;
  side: LabelSide;
  rect: Rect;
}

export interface LayoutInput {
  words: string[];
  width: number;
  height: number;
  fontPx: number;
  measure: (text: string, fontPx: number) => number;
  seed: number;
  /** Optional cap on independent layout attempts (best one wins). Defaults to a size-based value. */
  attempts?: number;
}
