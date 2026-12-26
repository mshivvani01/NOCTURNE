import type {
  LyricWord,
  RawLyricWord,
  SequenceInput,
  TimelineEvent,
  TimelineSnapshot,
  TimelineState,
  ValidationResult,
} from '../types/lyrics';

export const MAX_WORDS = 600;
export const MAX_WORD_LENGTH = 48;
/** Cap for music-sourced sequences (a whole song); demo / dev-panel sequences keep MAX_WORDS. */
export const MAX_SONG_WORDS = 2000;
/** External clock corrections smaller than this are ignored (the local clock keeps running). */
export const SYNC_TOLERANCE_S = 0.9;
/** Largest single clock step accepted by update(); protects against huge jumps (e.g. after the machine sleeps). */
export const MAX_UPDATE_MS = 1000;
export const DEFAULT_WORD_GAP_S = 0.6;
export const MIN_SPEED = 0.1;
export const MAX_SPEED = 4;

/**
 * Normalises untrusted timeline data. Never throws.
 * - non-array input => not ok
 * - entries with no usable text are dropped
 * - missing / invalid timestamps are inferred (previous time + default gap)
 * - out-of-order timestamps are stably sorted
 */
export function validateLyricWords(raw: unknown, maxWords: number = MAX_WORDS): ValidationResult {
  if (!Array.isArray(raw)) {
    return { ok: false, words: [], warnings: ['Lyric data must be an array of { text, time } entries.'] };
  }
  const warnings: string[] = [];
  let source: unknown[] = raw;
  if (source.length > maxWords) {
    warnings.push(`Only the first ${maxWords} words are used (${source.length} supplied).`);
    source = source.slice(0, maxWords);
  }

  const items: { text: string; time: number | null }[] = [];
  let missing = 0;
  source.forEach((entry, i) => {
    const obj: RawLyricWord | null =
      typeof entry === 'string' ? { text: entry } : typeof entry === 'object' && entry !== null ? entry : null;
    if (!obj) {
      warnings.push(`Entry ${i} ignored: not an object.`);
      return;
    }
    const text =
      typeof obj.text === 'string' ? obj.text.trim() : typeof obj.text === 'number' ? String(obj.text) : '';
    if (!text) {
      warnings.push(`Entry ${i} ignored: empty or missing text.`);
      return;
    }
    if (text.length > MAX_WORD_LENGTH) warnings.push(`Entry ${i} was longer than ${MAX_WORD_LENGTH} characters and has been truncated.`);
    const t = obj.time;
    if (typeof t === 'number' && Number.isFinite(t) && t >= 0) {
      items.push({ text: text.slice(0, MAX_WORD_LENGTH), time: t });
    } else {
      missing++;
      items.push({ text: text.slice(0, MAX_WORD_LENGTH), time: null });
    }
  });
  if (missing > 0) warnings.push(`${missing} word(s) had a missing or invalid timestamp; times were inferred.`);

  // Infer missing timestamps. A run of untimed words is spaced DEFAULT_WORD_GAP_S apart after the previous
  // timed word; if the next timed word arrives sooner than that, the run is spread evenly before it so the
  // inferred words never leapfrog (and are never re-ordered behind) a word that really belongs after them.
  const times: number[] = new Array(items.length);
  let prevTime: number | null = null;
  for (let i = 0; i < items.length; ) {
    const explicit = items[i].time;
    if (explicit !== null) {
      times[i] = explicit;
      prevTime = explicit;
      i++;
      continue;
    }
    let end = i;
    while (end < items.length && items[end].time === null) end++;
    const run = end - i;
    const next = end < items.length ? (items[end].time as number) : null;
    const base = prevTime ?? 0;
    // Leading run starts exactly at 0 (slot k = 0..run-1); otherwise slots follow the previous word (k = 1..run).
    const firstSlot = prevTime === null ? 0 : 1;
    let gap = DEFAULT_WORD_GAP_S;
    if (next !== null && next >= base) {
      const slotsBeforeNext = run + (prevTime === null ? 0 : 1);
      gap = Math.min(gap, (next - base) / slotsBeforeNext);
    }
    for (let k = 0; k < run; k++) times[i + k] = base + gap * (k + firstSlot);
    prevTime = times[end - 1];
    i = end;
  }
  const words: LyricWord[] = items.map((item, i) => ({ text: item.text, time: Math.round(times[i] * 1000) / 1000 }));

  let sorted = true;
  for (let i = 1; i < words.length; i++) {
    if (words[i].time < words[i - 1].time) {
      sorted = false;
      break;
    }
  }
  if (!sorted) {
    words.sort((a, b) => a.time - b.time);
    warnings.push('Timestamps were out of order and have been sorted.');
  }

  return { ok: words.length > 0, words, warnings };
}

/** Scene starts must be ascending, in range and begin with 0; anything else collapses to a single scene. */
export function normaliseGroups(groups: number[] | undefined, total: number): number[] {
  if (!groups || groups.length === 0 || groups[0] !== 0) return [0];
  for (let i = 0; i < groups.length; i++) {
    if (!Number.isInteger(groups[i]) || groups[i] >= total || (i > 0 && groups[i] <= groups[i - 1])) return [0];
  }
  return groups.slice();
}

type Listener = (event: TimelineEvent) => void;

/**
 * Independent, clock-driven word timeline. It owns no timers and no DOM: whoever
 * owns the frame loop calls `update(dtMs)`. It knows nothing about stars or music
 * platforms, so future LRC / media-session sources only need to produce a sequence.
 */
export class LyricsTimelineEngine {
  private words: LyricWord[] = [];
  private sequenceId = '';
  private groups: number[] = [0];
  private time = 0;
  private nextIndex = 0;
  private state: TimelineState = 'idle';
  private _speed = 1;
  private listeners = new Set<Listener>();

  get speed(): number {
    return this._speed;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Total demo length in seconds: the timestamp of the last word. */
  getDuration(): number {
    return this.words.length ? this.words[this.words.length - 1].time : 0;
  }

  /** Current playback position in seconds, clamped to [0, duration]. Preserved while paused. */
  getTime(): number {
    return Math.min(this.time, this.getDuration());
  }

  getSnapshot(): TimelineSnapshot {
    return {
      duration: this.getDuration(),
      state: this.state,
      speed: this._speed,
      total: this.words.length,
      revealed: this.nextIndex,
      sequenceId: this.sequenceId,
    };
  }

  /** Validate and install a sequence. Leaves the previous sequence untouched when invalid. */
  load(sequence: SequenceInput): ValidationResult {
    const result = validateLyricWords(sequence.words, Math.min(MAX_SONG_WORDS, Math.max(1, sequence.maxWords ?? MAX_WORDS)));
    if (!result.ok) return result;
    this.words = result.words;
    this.groups = normaliseGroups(sequence.groups, result.words.length);
    this.sequenceId = sequence.id;
    this.time = 0;
    this.nextIndex = 0;
    this.state = 'idle';
    this.emit({ type: 'load', sequenceId: sequence.id, words: this.words, groups: this.groups });
    this.emitState();
    return result;
  }

  /** Drops the current sequence (e.g. the song changed): nothing from it can be shown any more. */
  clear(): void {
    this.words = [];
    this.groups = [0];
    this.sequenceId = '';
    this.time = 0;
    this.nextIndex = 0;
    this.state = 'idle';
    this.emit({ type: 'load', sequenceId: '', words: [], groups: [0] });
    this.emitState();
  }

  hasWords(): boolean {
    return this.words.length > 0;
  }

  /** Jump to `seconds`: everything at or before it counts as revealed. Keeps playing/paused state (complete -> playing). */
  seek(seconds: number): void {
    if (this.words.length === 0 || !Number.isFinite(seconds)) return;
    this.time = Math.max(0, seconds);
    let lo = 0;
    let hi = this.words.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.words[mid].time <= this.time) lo = mid + 1;
      else hi = mid;
    }
    this.nextIndex = lo;
    if (this.state === 'complete' || this.state === 'idle') this.state = 'paused';
    this.emit({ type: 'seek', index: lo - 1 });
    if (this.nextIndex >= this.words.length) {
      this.state = 'complete';
    }
    this.emitState();
  }

  /**
   * Follows an external clock (the media player). Small drift is left alone; a jump re-seeks.
   * `playing=false` freezes the clock at the reported position.
   */
  syncTo(seconds: number, playing: boolean, toleranceS: number = SYNC_TOLERANCE_S): void {
    if (this.words.length === 0 || !Number.isFinite(seconds)) return;
    const drift = Math.abs(seconds - this.time);
    if (this.state === 'idle' || this.state === 'complete' || drift > toleranceS || (!playing && drift > 0.05)) this.seek(seconds);
    if (this.state === 'complete') return;
    const target: TimelineState = playing ? 'playing' : 'paused';
    if (this.state !== target) {
      this.state = target;
      this.emitState();
    }
  }

  /** Free-running presentation (unsynchronized lyrics): follows only play/pause, never the position. */
  freeRun(playing: boolean): void {
    if (this.words.length === 0) return;
    if (playing) {
      if (this.state === 'idle' || this.state === 'complete') this.start();
      else this.resume();
    } else {
      this.pause();
    }
  }

  /** Restart from zero and play. */
  start(): void {
    if (this.words.length === 0) return;
    this.time = 0;
    this.nextIndex = 0;
    this.state = 'playing';
    this.emit({ type: 'reset' });
    this.emitState();
  }

  pause(): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.emitState();
  }

  resume(): void {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.emitState();
  }

  /** Back to the beginning, stopped. */
  reset(): void {
    this.time = 0;
    this.nextIndex = 0;
    this.state = 'idle';
    this.emit({ type: 'reset' });
    this.emitState();
  }

  setSpeed(speed: number): void {
    const s = Number.isFinite(speed) ? speed : 1;
    this._speed = Math.min(MAX_SPEED, Math.max(MIN_SPEED, s));
    this.emitState();
  }

  /** Advance the clock. Emits one `reveal` per word whose timestamp has been reached. */
  update(dtMs: number): void {
    if (this.state !== 'playing') return;
    const step = Number.isFinite(dtMs) ? Math.min(MAX_UPDATE_MS, Math.max(0, dtMs)) : 0;
    this.time += (step / 1000) * this._speed;
    while (this.nextIndex < this.words.length && this.words[this.nextIndex].time <= this.time) {
      const index = this.nextIndex++;
      this.emit({ type: 'reveal', index, word: this.words[index] });
    }
    if (this.nextIndex >= this.words.length) {
      this.state = 'complete';
      this.emitState();
      this.emit({ type: 'complete' });
    }
  }

  dispose(): void {
    this.listeners.clear();
    if (this.state === 'playing') this.state = 'paused';
  }

  private emit(event: TimelineEvent): void {
    for (const listener of [...this.listeners]) {
      try {
        listener(event);
      } catch (error) {
        console.error('[NOCTURNE] timeline listener error', error);
      }
    }
  }

  private emitState(): void {
    this.emit({ type: 'state', snapshot: this.getSnapshot() });
  }
}
