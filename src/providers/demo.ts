import { DEFAULT_SEQUENCE } from '../data/demoLyrics';
import type { LyricsProvider, MediaSessionProvider, PlaybackSourceKind, TrackRef } from './types';

export const PLAYBACK_SOURCE: PlaybackSourceKind = 'demo';

export const DEMO_TRACK: TrackRef = { id: DEFAULT_SEQUENCE.id, title: DEFAULT_SEQUENCE.title };

/** Built-in original placeholder words; works with no network and no music app. */
export const demoLyricsProvider: LyricsProvider = {
  id: 'demo',
  license: 'builtin-original',
  getSequence: async () => DEFAULT_SEQUENCE,
};

/** "No media session": the app never claims that anything is playing. */
export const noMediaSession: MediaSessionProvider = {
  id: 'none',
  kind: 'none',
  getState: async () => null,
  subscribe: () => () => undefined,
};
