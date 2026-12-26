import { describe, expect, it } from 'vitest';
import { matchTrack, normalizeArtists, normalizeTitle, scoreMatch, trackKeyOf } from '../services/lyrics/trackMatcher';

const cand = (id: string, title: string, artist?: string, durationMs?: number, album?: string) => ({ id, meta: { title, artist, durationMs, album } });

describe('normalisation', () => {
  it('ignores case, accents, punctuation and edition noise', () => {
    expect(normalizeTitle('Café Del Mar (Remastered 2011)')).toBe('cafe del mar');
    expect(normalizeTitle('Song - Radio Edit')).toBe('song');
    expect(normalizeTitle('Song (feat. Someone)')).toBe('song');
    expect(normalizeTitle('Rock & Roll')).toBe('rock and roll');
  });
  it('keeps meaningful parentheses and non-Latin text intact', () => {
    expect(normalizeTitle('Heroes (We Could Be)')).toContain('we could be');
    expect(normalizeTitle('夜に駆ける')).toBe('夜に駆ける');
    expect(normalizeTitle('가을 아침')).toBe('가을 아침');
  });
  it('splits artists', () => {
    expect(normalizeArtists('A & B, C feat. D')).toEqual(['a', 'b', 'c', 'd']);
    expect(trackKeyOf({ title: '  ' })).toBeNull();
  });
});

describe('matching', () => {
  const track = { title: 'Midnight City', artist: 'M83', durationMs: 243000, album: "Hurry Up, We're Dreaming" };
  it('auto-accepts a strong, unambiguous match', () => {
    const r = matchTrack(track, [cand('1', 'Midnight City', 'M83', 244000), cand('2', 'Other Song', 'M83')]);
    expect(r.status).toBe('match');
  });
  it('never matches on title alone when the artists differ', () => {
    expect(matchTrack(track, [cand('1', 'Midnight City', 'Someone Else')]).status).toBe('none');
    expect(scoreMatch(track, { title: 'Midnight City', artist: 'Other' }).reasons).toContain('artist-differs');
  });
  it('does not auto-accept when the artist is unknown (asks the user instead)', () => {
    const r = matchTrack({ title: 'Midnight City' }, [cand('1', 'Midnight City', 'M83')]);
    expect(r.status).toBe('choose');
  });
  it('rejects a version with a clearly different duration from auto-use', () => {
    const r = matchTrack(track, [cand('1', 'Midnight City', 'M83', 400000)]);
    expect(r.status).not.toBe('match');
  });
  it('offers a choice when several candidates are equally good', () => {
    const r = matchTrack(track, [cand('1', 'Midnight City', 'M83', 243000), cand('2', 'Midnight City', 'M83', 243500)]);
    expect(r.status).toBe('choose');
    if (r.status === 'choose') expect(r.candidates.map((c) => c.item.id)).toEqual(['1', '2']); // deterministic order
  });
  it('returns none when nothing is close', () => {
    expect(matchTrack(track, [cand('1', 'Completely Different', 'M83')]).status).toBe('none');
    expect(matchTrack(track, []).status).toBe('none');
  });
});
