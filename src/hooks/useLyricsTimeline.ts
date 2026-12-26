import { useEffect, useMemo, useRef, useState } from 'react';
import { FALLBACK_SEQUENCE } from '../data/demoLyrics';
import type { ConstellationEngine } from '../engine/constellationEngine';
import { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import type { LyricWord, SequenceInput, TimelineSnapshot, ValidationResult } from '../types/lyrics';

const MAX_ANNOUNCED = 80;

export interface TimelineControls {
  /** Loads a sequence; invalid data falls back to the built-in example and returns the validation result. */
  load: (sequence: SequenceInput) => ValidationResult;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  setSpeed: (speed: number) => void;
}

/**
 * Creates the timeline engine and wires its events to the constellation engine.
 * React state only changes on discrete events (state changes, one word every few
 * hundred ms), never per animation frame.
 */
export function useLyricsTimeline(constellation: ConstellationEngine) {
  const [timeline] = useState(() => new LyricsTimelineEngine());
  const [snapshot, setSnapshot] = useState<TimelineSnapshot>(() => timeline.getSnapshot());
  const [revealed, setRevealed] = useState<string[]>([]);

  // Long songs are shown one scene (a short run of lines) at a time; the demo is a single scene.
  const scenes = useRef<{ words: LyricWord[]; starts: number[]; current: number }>({ words: [], starts: [0], current: 0 });

  useEffect(() => {
    const sc = scenes.current;
    const sceneOf = (index: number): number => {
      let s = 0;
      while (s + 1 < sc.starts.length && sc.starts[s + 1] <= index) s++;
      return s;
    };
    const enterScene = (s: number, fadeIn: boolean): void => {
      const from = sc.starts[s] ?? 0;
      const to = sc.starts[s + 1] ?? sc.words.length;
      sc.current = s;
      constellation.setWords(sc.words.slice(from, to).map((w) => w.text), fadeIn);
    };
    const off = timeline.subscribe((event) => {
      switch (event.type) {
        case 'load':
          sc.words = event.words;
          sc.starts = event.groups;
          enterScene(0, false);
          setRevealed([]);
          break;
        case 'reset':
          if (sc.current !== 0) enterScene(0, false);
          else constellation.reset(true);
          setRevealed([]);
          break;
        case 'reveal': {
          const s = sceneOf(event.index);
          if (s !== sc.current) enterScene(s, true);
          const local = event.index - sc.starts[s];
          constellation.reveal(local);
          constellation.setActive(local);
          setRevealed((prev) => [...prev.slice(-(MAX_ANNOUNCED - 1)), event.word.text]);
          setSnapshot(timeline.getSnapshot());
          break;
        }
        case 'seek': {
          if (event.index < 0) {
            enterScene(0, false);
            constellation.setActive(null);
            setRevealed([]);
            break;
          }
          const s = sceneOf(event.index);
          enterScene(s, false);
          const local = event.index - sc.starts[s];
          for (let i = 0; i <= local; i++) constellation.revealInstant(i);
          constellation.setActive(local);
          setRevealed([sc.words[event.index].text]);
          break;
        }
        case 'state':
          setSnapshot(event.snapshot);
          break;
        default:
          break;
      }
    });
    return off;
  }, [timeline, constellation]);

  const controls = useMemo<TimelineControls>(
    () => ({
      load: (sequence) => {
        const result = timeline.load(sequence);
        if (result.ok) return result;
        console.warn('[NOCTURNE] invalid lyric sequence, using fallback:', result.warnings);
        timeline.load(FALLBACK_SEQUENCE);
        return result;
      },
      start: () => timeline.start(),
      pause: () => timeline.pause(),
      resume: () => timeline.resume(),
      reset: () => timeline.reset(),
      setSpeed: (speed) => timeline.setSpeed(speed),
    }),
    [timeline],
  );

  return { timeline, snapshot, revealed, controls };
}
