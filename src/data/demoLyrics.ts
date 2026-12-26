import type { LyricSequence, LyricWord } from '../types/lyrics';

/** Builds timed words from lines of text. All text here is original placeholder content. */
function fromLines(lines: string[], startS = 0, wordGapS = 0.6, lineGapS = 1.0): LyricWord[] {
  const words: LyricWord[] = [];
  let t = startS;
  lines.forEach((line, li) => {
    line
      .split(/\s+/)
      .filter(Boolean)
      .forEach((text, wi) => {
        if (wi > 0) t += wordGapS;
        words.push({ text, time: Math.round(t * 100) / 100 });
      });
    if (li < lines.length - 1) t += wordGapS + lineGapS;
  });
  return words;
}

/** The exact example from the Phase 1 brief. */
const BRIEF_EXAMPLE: LyricWord[] = [
  { text: 'I', time: 0.0 },
  { text: 'see', time: 0.6 },
  { text: 'you', time: 1.2 },
  { text: 'in', time: 1.8 },
  { text: 'the', time: 2.4 },
  { text: 'stars', time: 3.0 },
  { text: 'tonight', time: 3.8 },
];

export const FALLBACK_SEQUENCE: LyricSequence = {
  id: 'brief-example',
  title: 'Brief example (7 words)',
  words: BRIEF_EXAMPLE,
};

/** Default demo: the brief's example line, followed by more original placeholder lines. */
export const DEFAULT_SEQUENCE: LyricSequence = {
  id: 'midnight',
  title: 'Midnight (default demo)',
  words: [
    ...BRIEF_EXAMPLE,
    ...fromLines(
      [
        'soft light drifting through the dark',
        'every wish a tiny spark',
        'quiet silver on the water',
        'we are written in the sky',
        'slow and bright and far away',
        'hold the night a little longer',
      ],
      5.2,
    ),
  ],
};

const LONG_LINES = [
  'under the hush of a violet moon',
  'the whole sky learns to breathe',
  'small lanterns wake one by one',
  'tracing paths we cannot name',
  'a river of pale light unfolds',
  'across the silence of the hills',
  'every shadow carries a song',
  'every song becomes a star',
  'and the dark grows gentle again',
  'wide and endless and warm',
];

/** Dev sequences for testing the engine. */
export const DEV_SEQUENCES: LyricSequence[] = [
  DEFAULT_SEQUENCE,
  FALLBACK_SEQUENCE,
  { id: 'short', title: 'Short (4 words)', words: fromLines(['stay a while longer'], 0, 0.9).concat({ text: 'please', time: 3.4 }) },
  { id: 'long', title: 'Long (~60 words)', words: fromLines(LONG_LINES, 0, 0.35, 0.6) },
  {
    id: 'stress',
    title: 'Stress (~120 words)',
    words: fromLines([...LONG_LINES, ...LONG_LINES.slice().reverse()], 0, 0.22, 0.35),
  },
];
