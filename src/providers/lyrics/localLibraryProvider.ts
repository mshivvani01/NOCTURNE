import type { LyricsDocument, LyricsMeta } from '../../types/lyrics';
import type { LyricsLibrary } from '../../services/lyrics/lyricsLibrary';
import { matchTrack, trackKeyOf } from '../../services/lyrics/trackMatcher';
import type { LyricsCandidate, LyricsSourceProvider, SearchOutcome } from './types';

export const LOCAL_PROVIDER_ID = 'local-library';

/** Lyrics the user imported (.lrc / .txt). Entirely offline; nothing is transmitted. */
export class LocalLibraryProvider implements LyricsSourceProvider {
  readonly info = { id: LOCAL_PROVIDER_ID, authorization: 'user-provided' as const, dataTransmitted: '', priority: 0, displayName: 'Local lyrics library' };

  constructor(private readonly library: LyricsLibrary) {}

  async search(track: LyricsMeta, signal: AbortSignal): Promise<SearchOutcome> {
    if (signal.aborted) return { status: 'none' };
    const key = trackKeyOf(track);
    const entries = this.library.list();
    if (key) {
      const pinned = entries.find((e) => e.trackKeys.includes(key));
      if (pinned) {
        return {
          status: 'match',
          candidate: { id: pinned.id, providerId: LOCAL_PROVIDER_ID, meta: pinned.meta, match: { score: 1, strong: true, reasons: ['exact'] }, pinned: true },
        };
      }
    }
    const outcome = matchTrack(track, entries.map((e) => ({ id: e.id, meta: e.meta })));
    const toCandidate = (id: string, meta: LyricsMeta, match: LyricsCandidate['match']): LyricsCandidate => ({ id, providerId: LOCAL_PROVIDER_ID, meta, match, pinned: false });
    if (outcome.status === 'match') return { status: 'match', candidate: toCandidate(outcome.best.item.id, outcome.best.item.meta, outcome.best.match) };
    if (outcome.status === 'choose') {
      return { status: 'choose', candidates: outcome.candidates.map((c) => toCandidate(c.item.id, c.item.meta, c.match)) };
    }
    return { status: 'none' };
  }

  async load(candidate: LyricsCandidate, signal: AbortSignal): Promise<LyricsDocument | null> {
    if (signal.aborted) return null;
    const entry = this.library.get(candidate.id);
    return entry ? this.library.toDocument(entry, LOCAL_PROVIDER_ID) : null;
  }
}
