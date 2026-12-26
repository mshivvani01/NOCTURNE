import { describe, expect, it } from 'vitest';
import {
  detectLyricsLanguage,
  UNSUPPORTED_LANGUAGE_MESSAGE,
} from '../services/lyrics/languageDetector';

describe('4.0.0 strict English-only language detection', () => {
  it('exposes the exact required unsupported-language message', () => {
    expect(UNSUPPORTED_LANGUAGE_MESSAGE).toBe('NOCTURNE currently supports English lyrics only.');
  });

  it('accepts standard English lyrics and strips LRC timestamps/metadata/section headers', () => {
    const lrc = [
      '[ti:Starlight Echoes]',
      '[ar:Test Artist]',
      '[00:01.00] [Verse 1]',
      '[00:05.00] Walking through the quiet night under silver stars',
      '[00:10.00] We are waiting for the morning light to find us here',
      '[00:15.00] Every shadow fades away when you hold my hand',
    ].join('\n');
    const r = detectLyricsLanguage(lrc, 'lrc');
    expect(r.classification).toBe('english');
    expect(r.confidence).toBeGreaterThanOrEqual(0.8);
    expect(r.englishLineCount).toBe(3);
    expect(r.nonEnglishLineCount).toBe(0);
  });

  it('handles contractions, slang, informal English, and repeated lines', () => {
    const slang = [
      "[00:01.00] I'm gonna keep on runnin' through the city tonight",
      "[00:04.00] Ain't nobody gonna stop us, yeah we're feelin' alright",
      "[00:08.00] You've gotta believe me, I don't wanna let go",
      "[00:12.00] We're gonna make it, yeah we're gonna make it",
      "[00:16.00] Oh yeah, yeah, yeah, I'm never lookin' back",
    ].join('\n');
    const r = detectLyricsLanguage(slang, 'lrc');
    expect(r.classification).toBe('english');
    expect(r.confidence).toBeGreaterThanOrEqual(0.75);
  });

  it.each([
    ['Tamil', '[00:05.00] காதல் என்பது கனவு போல\n[00:10.00] இரவு முழுதும் நிலவு பாடும்'],
    ['Hindi', '[00:05.00] तुम ही हो मेरी जिंदगी\n[00:10.00] दिल की धड़कन तुमसे ही है'],
    ['Telugu', '[00:05.00] నీ ప్రేమలో నేను ఉన్నాను\n[00:10.00] నా హృదయం నీ కోసమే'],
    ['Malayalam', '[00:05.00] നിൻ്റെ പുഞ്ചിരി എനിക്ക് പ്രാണനാണ്\n[00:10.00] രാത്രി മുഴുവൻ നിലാവ് പാടും'],
    ['Korean', '[00:05.00] 사랑해요 그대만을 영원히\n[00:10.00] 오늘 밤도 별빛 아래서'],
    ['Japanese', '[00:05.00] 君の名前を呼んでいる\n[00:10.00] 夜空の星を見上げて'],
    ['Chinese', '[00:05.00] 夜空中最亮的星\n[00:10.00] 请照亮我前行'],
    ['Spanish', '[00:05.00] Siempre te quiero en la noche sin final\n[00:10.00] Mi corazón late por tu amor y tu cielo'],
    ['French', '[00:05.00] Je suis toujours dans la nuit sans toi\n[00:10.00] Mon cœur ne veut jamais oublier ton amour'],
    ['German', '[00:05.00] Ich liebe dich in dieser dunklen Nacht\n[00:10.00] Mein Herz kann nicht ohne deine Liebe sein'],
  ])('rejects %s lyrics as non-english', (_lang, sample) => {
    const r = detectLyricsLanguage(sample, 'lrc');
    expect(r.classification).toBe('non-english');
    expect(r.nonEnglishLineCount).toBeGreaterThan(0);
  });

  it.each([
    ['Romanized Tamil', '[00:05.00] Naan unnai kaadhalikkiren anbe uyire\n[00:10.00] Enna sollu en nenjam unakku thaan\n[00:15.00] Iravu muzhuthum nilavu paadum kanmani'],
    ['Romanized Hindi/Urdu', '[00:05.00] Tum hi ho meri aashiqui aur meri zindagi\n[00:10.00] Dil mein tere bina kuch bhi nahin hai\n[00:15.00] Raat din tera intezaar karta hoon'],
    ['Romanized Korean', '[00:05.00] Saranghaeyo neoreul jigeum bogo sipeo\n[00:10.00] Oneul bamdo uri gaseum soge byeol\n[00:15.00] Gajima mianhae neoneun nae kkum'],
    ['Romanized Japanese', '[00:05.00] Kimi no koto wo zutto omotte iru yo\n[00:10.00] Kokoro no naka de itsumo sakende iru\n[00:15.00] Yozora no hoshi ga hikaru ashita e'],
  ])('detects %s (Latin script) as non-english', (_lang, sample) => {
    const r = detectLyricsLanguage(sample, 'lrc');
    expect(r.classification).toBe('non-english');
  });

  it('filters mixed-language tracks to English sections only while preserving original timestamps', () => {
    const mixed = [
      '[00:05.00] Walking down the empty street tonight',
      '[00:10.00] Siempre te quiero en mi corazón',
      '[00:15.00] Waiting for the morning sun to rise',
      '[00:20.00] Por la noche sin tu amor',
      '[00:25.00] Never gonna leave you here alone',
    ].join('\n');
    const r = detectLyricsLanguage(mixed, 'lrc');
    expect(r.classification).toBe('mixed');
    expect(r.filteredText).toBeDefined();
    expect(r.filteredText).toContain('[00:05.00] Walking down the empty street tonight');
    expect(r.filteredText).toContain('[00:15.00] Waiting for the morning sun to rise');
    expect(r.filteredText).toContain('[00:25.00] Never gonna leave you here alone');
    expect(r.filteredText).not.toContain('Siempre');
    expect(r.filteredText).not.toContain('noche');
  });

  it('classifies instrumental markers and empty text as instrumental', () => {
    expect(detectLyricsLanguage('[00:00.00] [Instrumental]', 'lrc').classification).toBe('instrumental');
    expect(detectLyricsLanguage('♪ ♫ ♪', 'txt').classification).toBe('instrumental');
    expect(detectLyricsLanguage('   \n  ', 'txt').classification).toBe('unknown');
  });

  it('classifies ambiguous or insufficient text as unknown instead of guessing English', () => {
    expect(detectLyricsLanguage('oh la la', 'txt').classification).toBe('unknown');
    expect(detectLyricsLanguage('zqxw vbnm kljh', 'txt').classification).toBe('unknown');
  });
});
