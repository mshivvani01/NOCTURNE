import { describe, expect, it } from 'vitest';
import { matchConfidence, matchTrack, scoreMatch } from '../services/lyrics/trackMatcher';
import type { LyricsMeta } from '../types/lyrics';

/**
 * 3.3.0 matching matrix. The rule under test: a lyric is applied automatically only when it is clearly the same song and
 * recording; a different recording (live, remix, acoustic, cover, sped up...) or an ambiguous tie is never applied silently.
 */
const T = (title: string, artist?: string, album?: string, durationMs?: number): LyricsMeta => ({ title, artist, album, durationMs });
const C = (id: string, meta: LyricsMeta) => ({ id, meta });
const SONG = T('Blinding Lights', 'The Weeknd', 'After Hours', 200_000);

const outcome = (track: LyricsMeta, cands: Array<{ id: string; meta: LyricsMeta }>): string => {
  const r = matchTrack(track, cands);
  return r.status === 'match' ? `match:${r.best.item.id}` : r.status === 'choose' ? `choose:${r.candidates.map((c) => c.item.id).join(',')}` : 'none';
};

describe('3.3.0 automatic acceptance', () => {
  it('accepts the same recording (title, artist, album, duration within a few seconds)', () => {
    expect(outcome(SONG, [C('a', T('Blinding Lights', 'The Weeknd', 'After Hours', 200_040))])).toBe('match:a');
  });
  it('accepts when only the track has no duration (nothing contradicts)', () => {
    expect(outcome(T('Blinding Lights', 'The Weeknd'), [C('a', SONG)])).toBe('match:a');
  });
  it('treats featured-artist credits as the same song, on either side', () => {
    expect(outcome(T('Song (feat. Guest)', 'Main', 'Alb', 180_000), [C('f', T('Song', 'Main', 'Alb', 180_500))])).toBe('match:f');
    expect(outcome(T('Song', 'Main, Guest', 'Alb', 180_000), [C('f', T('Song', 'Main', 'Alb', 180_500))])).toBe('match:f');
  });
  it('treats remaster, explicit/clean and radio-edit labels as the same recording', () => {
    expect(outcome(T('Song - 2011 Remaster', 'Main', undefined, 180_000), [C('r', T('Song [Explicit]', 'Main', undefined, 181_000))])).toBe('match:r');
    expect(outcome(T('Song - Radio Edit', 'A', undefined, 200_000), [C('a', T('Song', 'A', undefined, 200_000))])).toBe('match:a');
  });
  it('does not mistake a title word for a version tag ("Live and Let Die")', () => {
    expect(outcome(T('Live and Let Die', 'Wings', undefined, 190_000), [C('a', T('Live and Let Die', 'Wings', undefined, 191_000))])).toBe('match:a');
  });
  it('matches non-Latin titles exactly', () => {
    expect(outcome(T('夜に駆ける', 'YOASOBI', undefined, 260_000), [C('a', T('夜に駆ける', 'YOASOBI', undefined, 260_500))])).toBe('match:a');
  });
  it('prefers the studio version over an acoustic one when both are offered', () => {
    expect(outcome(SONG, [C('ac', T('Blinding Lights (Acoustic)', 'The Weeknd', undefined, 190_000)), C('st', T('Blinding Lights', 'The Weeknd', 'After Hours', 200_100))])).toBe('match:st');
  });
});

describe('3.3.0 never applied silently', () => {
  it('rejects a live recording when only a live recording is offered', () => {
    expect(outcome(SONG, [C('live', T('Blinding Lights - Live', 'The Weeknd', 'After Hours', 230_000))])).toBe('none');
  });
  it('rejects a cover by another artist (artists known and different)', () => {
    expect(outcome(SONG, [C('c', T('Blinding Lights', 'Some Band', 'Covers', 200_000))])).toBe('none');
  });
  it('rejects sped-up and slowed+reverb edits', () => {
    expect(outcome(SONG, [C('s', T('Blinding Lights (Sped Up)', 'The Weeknd', undefined, 170_000))])).toBe('none');
    expect(outcome(SONG, [C('s', T('Blinding Lights - Slowed + Reverb', 'The Weeknd', undefined, 250_000))])).toBe('none');
  });
  it('asks when the playing track is a remix/live cut and only the plain version exists', () => {
    expect(outcome(T('Blinding Lights - Remix', 'The Weeknd'), [C('p', SONG)])).toBe('choose:p');
    expect(outcome(T('Song (Live)', 'A'), [C('a', T('Song', 'A'))])).toBe('choose:a');
  });
  it('asks when the candidate duration is far off (an extended mix is not the album cut)', () => {
    expect(outcome(SONG, [C('e', T('Blinding Lights', 'The Weeknd', 'After Hours', 380_000))])).toBe('choose:e');
  });
  it('asks when the candidate has no artist (title alone is never enough)', () => {
    expect(outcome(SONG, [C('a', T('Blinding Lights', undefined, undefined, 200_000))])).toBe('choose:a');
  });
  it('asks on a genuine tie (same title and artist on two releases, nothing to separate them)', () => {
    expect(outcome(T('Home', 'Edith', undefined, 200_000), [C('a', T('Home', 'Edith', 'X', 200_000)), C('b', T('Home', 'Edith', 'Y', 200_200))])).toBe('choose:a,b');
  });
  it('does not confuse different parts or reprises of a song', () => {
    expect(outcome(T('Song Pt. 2', 'A', undefined, 200_000), [C('a', T('Song Pt. 1', 'A', undefined, 200_000))])).toBe('none');
    expect(outcome(T('Song, Pt. II', 'A', undefined, 200_000), [C('a', T('Song, Pt. I', 'A', undefined, 200_000))])).toBe('none');
    expect(outcome(T('Song (Reprise)', 'A'), [C('a', T('Song', 'A'))])).toBe('none');
  });
});

describe('3.3.0 duplicate titles', () => {
  it('picks the right artist when two songs share a title', () => {
    expect(outcome(T('Home', 'Edith', 'X', 200_000), [C('a', T('Home', 'Edith', 'X', 200_000)), C('b', T('Home', 'Phillip', 'Y', 200_000))])).toBe('match:a');
  });
  it('uses the album to break a tie', () => {
    expect(outcome(T('Home', 'Edith', 'Y', 200_000), [C('a', T('Home', 'Edith', 'X', 200_000)), C('b', T('Home', 'Edith', 'Y', 200_000))])).toBe('match:b');
  });
});

describe('3.3.0 confidence labels follow the score', () => {
  it('high only for strong matches; medium for plausible; low otherwise', () => {
    expect(matchConfidence(scoreMatch(SONG, T('Blinding Lights', 'The Weeknd', 'After Hours', 200_000)))).toBe('high');
    expect(matchConfidence(scoreMatch(T('Blinding Lights - Remix', 'The Weeknd'), SONG))).not.toBe('high');
    expect(scoreMatch(SONG, T('Blinding Lights', 'Some Band')).reasons).toContain('artist-differs');
  });
});
