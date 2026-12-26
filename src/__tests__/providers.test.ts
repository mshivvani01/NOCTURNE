import { describe, expect, it } from 'vitest';
import { DEMO_TRACK, PLAYBACK_SOURCE, demoLyricsProvider, noMediaSession } from '../providers/demo';
import { validateLyricWords } from '../engine/lyricsTimelineEngine';

describe('music-integration seams (preparation only)', () => {
  it('the demo works with no media session and no network: built-in original lyrics', async () => {
    const seq = await demoLyricsProvider.getSequence(DEMO_TRACK);
    expect(seq).not.toBeNull();
    expect(validateLyricWords(seq!.words).ok).toBe(true);
    expect(demoLyricsProvider.license).toBe('builtin-original');
    expect(PLAYBACK_SOURCE).toBe('demo');
  });
  it('the placeholder media session never reports anything playing', async () => {
    expect(noMediaSession.kind).toBe('none');
    expect(await noMediaSession.getState()).toBeNull();
    let called = 0;
    const off = noMediaSession.subscribe(() => called++);
    off();
    expect(called).toBe(0);
  });
});
