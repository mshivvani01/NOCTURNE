import { UNSUPPORTED_LANGUAGE_MESSAGE } from './languageDetector';

/**
 * Automatic lyrics discovery state machine (V4.0). Pure: no timers, no I/O. MusicSession owns the instance and uses
 * `transition` so an impossible jump (e.g. READY -> LOADING_LYRICS without a new search) is rejected rather than shown.
 */
export type DiscoveryState =
  | 'IDLE'
  | 'DETECTING_TRACK'
  | 'SEARCHING_LYRICS'
  | 'MATCH_REVIEW'
  | 'LOADING_LYRICS'
  | 'READY'
  | 'NO_LYRICS'
  | 'UNSUPPORTED_LANGUAGE'
  | 'INSTRUMENTAL'
  | 'NOT_CONFIGURED'
  | 'UNAVAILABLE'
  | 'ERROR';

export type DiscoveryEvent =
  | 'RESET' // no media / back to demo
  | 'TRACK_DETECTING' // media session present, identity not known yet (or just changed)
  | 'SEARCH_STARTED'
  | 'MATCHES_FOUND' // several possible versions: user must choose
  | 'LOAD_STARTED' // a candidate was accepted/chosen; fetching its lyrics
  | 'LYRICS_READY'
  | 'NOT_FOUND'
  | 'UNSUPPORTED_LANGUAGE' // non-English lyrics rejected by English-only policy
  | 'INSTRUMENTAL_TRACK' // track has no vocals
  | 'PROVIDER_NOT_CONFIGURED' // no online provider configured / online lookup off, nothing local
  | 'PROVIDER_UNAVAILABLE'
  | 'FAILED';

const ANY: readonly DiscoveryState[] = [
  'IDLE',
  'DETECTING_TRACK',
  'SEARCHING_LYRICS',
  'MATCH_REVIEW',
  'LOADING_LYRICS',
  'READY',
  'NO_LYRICS',
  'UNSUPPORTED_LANGUAGE',
  'INSTRUMENTAL',
  'NOT_CONFIGURED',
  'UNAVAILABLE',
  'ERROR',
];

const TABLE: Record<DiscoveryEvent, { from: readonly DiscoveryState[]; to: DiscoveryState }> = {
  RESET: { from: ANY, to: 'IDLE' },
  TRACK_DETECTING: { from: ANY, to: 'DETECTING_TRACK' },
  SEARCH_STARTED: { from: ANY, to: 'SEARCHING_LYRICS' }, // a new track (or a retry) may start a search from anywhere
  MATCHES_FOUND: { from: ['SEARCHING_LYRICS'], to: 'MATCH_REVIEW' },
  LOAD_STARTED: { from: ['SEARCHING_LYRICS', 'MATCH_REVIEW'], to: 'LOADING_LYRICS' },
  LYRICS_READY: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS'], to: 'READY' },
  NOT_FOUND: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS'], to: 'NO_LYRICS' },
  UNSUPPORTED_LANGUAGE: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS'], to: 'UNSUPPORTED_LANGUAGE' },
  INSTRUMENTAL_TRACK: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS'], to: 'INSTRUMENTAL' },
  PROVIDER_NOT_CONFIGURED: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS'], to: 'NOT_CONFIGURED' },
  PROVIDER_UNAVAILABLE: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS'], to: 'UNAVAILABLE' },
  FAILED: { from: ['SEARCHING_LYRICS', 'LOADING_LYRICS', 'DETECTING_TRACK'], to: 'ERROR' },
};

/** Returns the next state, or null when the event is not valid from `from` (the caller keeps its current state). */
export function transition(from: DiscoveryState, event: DiscoveryEvent): DiscoveryState | null {
  const rule = TABLE[event];
  return rule.from.includes(from) ? rule.to : null;
}

export interface StatusContext {
  /** True when lyrics are ready but have no real timing. */
  unsynchronized?: boolean;
  /** Why the discovery is unavailable, when known. */
  failure?: 'offline' | 'timeout' | 'rate-limited' | 'unauthorized' | 'unavailable';
  /** For NOT_CONFIGURED: online lookup switched off by the user vs. no authorized provider configured. */
  notConfiguredReason?: 'not-configured' | 'disabled';
}

/** Short, user-facing wording for each state. */
export function statusMessage(state: DiscoveryState, ctx: StatusContext = {}): string {
  switch (state) {
    case 'IDLE':
      return '';
    case 'DETECTING_TRACK':
      return 'Detecting track…';
    case 'SEARCHING_LYRICS':
      return 'Fetching synchronized lyrics…';
    case 'MATCH_REVIEW':
      return 'Choose a matching version';
    case 'LOADING_LYRICS':
      return 'Loading lyrics…';
    case 'READY':
      return ctx.unsynchronized ? 'Lyrics ready · not timed to the song' : 'English lyrics synchronized';
    case 'NO_LYRICS':
      return 'Lyrics unavailable';
    case 'UNSUPPORTED_LANGUAGE':
      return UNSUPPORTED_LANGUAGE_MESSAGE;
    case 'INSTRUMENTAL':
      return 'Instrumental track · no vocals';
    case 'NOT_CONFIGURED':
      return ctx.notConfiguredReason === 'disabled'
        ? 'Offline mode · online lookup is off in Settings'
        : 'Provider setup required · import lyrics for this song';
    case 'UNAVAILABLE':
      switch (ctx.failure) {
        case 'offline':
          return 'Offline mode · lyrics source unavailable';
        case 'rate-limited':
          return 'Lyrics source is busy · will retry';
        case 'unauthorized':
          return 'Provider setup required';
        case 'timeout':
          return 'Lyrics source did not respond · will retry';
        default:
          return 'Lyrics source unavailable · will retry';
      }
    case 'ERROR':
      return 'Lyrics could not be loaded';
  }
}
