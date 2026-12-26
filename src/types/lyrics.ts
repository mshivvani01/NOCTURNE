/** A single timed word. `time` is seconds from the start of the sequence. */
export interface LyricWord {
  text: string;
  time: number;
}

/** Anything a sequence source (demo data, future LRC parser, dev panel) may hand to the timeline. */
export interface SequenceInput {
  id: string;
  title: string;
  words: unknown;
  /** Optional scene starts (word indices, ascending, first = 0). Long songs are shown one scene at a time. */
  groups?: number[];
  /** Raise the per-sequence word cap (songs). Defaults to MAX_WORDS. */
  maxWords?: number;
}

export interface LyricSequence extends SequenceInput {
  words: LyricWord[];
}

export interface RawLyricWord {
  text?: unknown;
  time?: unknown;
}

export interface ValidationResult {
  ok: boolean;
  words: LyricWord[];
  warnings: string[];
}

export type TimelineState = 'idle' | 'playing' | 'paused' | 'complete';

export interface TimelineSnapshot {
  /** Total length in seconds (timestamp of the last word). */
  duration: number;
  state: TimelineState;
  speed: number;
  total: number;
  revealed: number;
  sequenceId: string;
}

export type TimelineEvent =
  | { type: 'load'; sequenceId: string; words: LyricWord[]; groups: number[] }
  /** The clock jumped (external sync). `index` is the last revealed word, or -1 when none. */
  | { type: 'seek'; index: number }
  | { type: 'reset' }
  | { type: 'reveal'; index: number; word: LyricWord }
  | { type: 'complete' }
  | { type: 'state'; snapshot: TimelineSnapshot };

// ---- Music-aware lyrics (1.6) ---------------------------------------------------------

export type LyricsKind = 'lrc' | 'txt';

/**
 * How trustworthy the word times are.
 *  - 'word-exact'     : the source supplied per-word timestamps (enhanced LRC).
 *  - 'line-estimated' : the source supplied LINE timestamps; word times are interpolated (NOT karaoke-grade).
 *  - 'mixed'          : some lines exact, some estimated.
 *  - 'unsynchronized' : plain text; no timing from the source at all. Free-running presentation only.
 */
export type TimingMode = 'word-exact' | 'line-estimated' | 'mixed' | 'unsynchronized';

export interface LyricsMeta {
  title?: string;
  artist?: string;
  album?: string;
  durationMs?: number;
}

/** An authorised lyrics document, before it is turned into a word timeline. */
export interface LyricsDocument {
  id: string;
  providerId: string;
  kind: LyricsKind;
  /** Raw text, treated purely as data. */
  text: string;
  meta: LyricsMeta;
  /** Plain-text pacing chosen by the user (words per minute). */
  paceWpm?: number;
  /** 3.3.0: credit the lyric's SOURCE requires to be shown with it. Absent for the user's own imported files. */
  credit?: LyricsCredit;
}

/** Text only. NOCTURNE never opens or fetches `backlinkUrl`; it is displayed as provider-supplied information. */
export interface LyricsCredit {
  /** e.g. "Lyrics from LRCLIB". */
  attribution?: string;
  /** Rights-holder line supplied with the lyrics (shown verbatim when present). */
  copyright?: string;
  backlinkUrl?: string;
}

export interface TimelineBuild {
  words: LyricWord[];
  /** Scene start indices (always begins with 0 when words exist). */
  groups: number[];
  /** Word index at which each lyric line starts (for line-level display / debugging). */
  lineStarts: number[];
  timingMode: TimingMode;
  warnings: string[];
}
