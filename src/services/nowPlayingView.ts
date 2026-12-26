import { formatClock } from '../engine/playbackController';
import { estimatePosition } from './media/mediaTracker';
import type { MusicViewState } from './musicSession';
import type { LyricsCredit, TimingMode } from '../types/lyrics';
import { statusMessage } from './lyrics/discoveryState';

export interface NowPlayingView {
  /** Primary line (title, or one of the two fixed "nothing to show" messages). */
  headline: string;
  /** Artist and album, when known. */
  detail: string;
  /** Playback status + position, when known. */
  playback: string;
  /** Lyrics availability / timing honesty line. */
  lyrics: string;
  /** True when a track title is being shown (as opposed to a placeholder message). */
  hasTrack: boolean;
  /** 3.3.0: source credit for retrieved lyrics (attribution + rights-holder line), shown while they are on screen. */
  credit: string;
  /** V4.0: concise connection indicator ("Spotify connected" / "Waiting for Spotify"). */
  connection: string;
}

/** Joins the parts of a lyrics credit into one quiet line (text only; a backlink is shown as text, never as a link). */
export function creditLine(credit: LyricsCredit | undefined): string {
  if (!credit) return '';
  return [credit.attribution, credit.copyright, credit.backlinkUrl].filter(Boolean).join(' · ');
}

export const NO_MEDIA = 'No media detected';
export const MEDIA_UNAVAILABLE = 'Media information unavailable';

const STATUS: Record<string, string> = { playing: 'Playing', paused: 'Paused', stopped: 'Stopped', unknown: '' };

export function timingLabel(mode: TimingMode | undefined): string {
  switch (mode) {
    case 'word-exact':
      return 'Lyrics synchronized · exact word timing';
    case 'line-estimated':
      return 'Lyrics synchronized · estimated word timing';
    case 'mixed':
      return 'Lyrics synchronized · partly estimated word timing';
    case 'unsynchronized':
      return 'Unsynchronized text · not timed to the song';
    default:
      return '';
  }
}

/** Pure view-model: never invents track details; placeholders are the exact wording required by the product spec. */
export function nowPlayingView(state: MusicViewState, now: number): NowPlayingView {
  const { media, lyrics } = state;
  const blank: NowPlayingView = {
    headline: NO_MEDIA,
    detail: '',
    playback: '',
    lyrics: '',
    hasTrack: false,
    credit: '',
    connection: 'Waiting for Spotify',
  };
  if (media.presence === 'none') return blank;
  if (media.presence === 'unavailable' || media.presence === 'no-metadata') {
    return {
      ...blank,
      headline: MEDIA_UNAVAILABLE,
      connection: media.presence === 'no-metadata' ? 'Spotify connected · waiting for playback' : 'Waiting for Spotify',
    };
  }
  const info = media.info;
  const detail = [info?.artist, info?.album].filter(Boolean).join(' · ');
  const pos = estimatePosition(media, now);
  const dur = info?.durationMs;
  const status = STATUS[media.status] ?? '';
  const time = pos !== null ? (dur ? `${formatClock(pos / 1000)} / ${formatClock(dur / 1000)}` : formatClock(pos / 1000)) : dur ? `— / ${formatClock(dur / 1000)}` : '';
  const playback = [status, time].filter(Boolean).join(' · ');
  let lyricsLine = '';
  switch (lyrics.phase) {
    case 'ready':
      lyricsLine = lyrics.note ?? timingLabel(lyrics.timingMode);
      if (!lyrics.note && lyrics.timingMode !== 'unsynchronized' && state.syncQuality === 'stale') lyricsLine += ' · player position not updating';
      break;
    case 'idle':
      lyricsLine = lyrics.discovery === 'DETECTING_TRACK' ? statusMessage('DETECTING_TRACK') : '';
      break;
    default:
      lyricsLine = statusMessage(lyrics.discovery, { failure: lyrics.failure, notConfiguredReason: lyrics.notConfiguredReason });
      break;
  }
  return {
    headline: info?.title ?? MEDIA_UNAVAILABLE,
    detail,
    playback,
    lyrics: lyricsLine,
    hasTrack: Boolean(info?.title),
    credit: lyrics.phase === 'ready' ? creditLine(lyrics.credit) : '',
    connection: 'Spotify connected',
  };
}
