import type { LyricsMeta } from '../../types/lyrics';

/**
 * Deterministic track matching. Never matches on title alone when both artists are known and differ,
 * and only auto-accepts a candidate when title AND artist agree and the duration (if both known) is compatible.
 */
const NOISE =
  /\b(feat|ft|featuring|with|remaster(ed)?|version|edit|mix|remix|rmx|unplugged|instrumental|live|deluxe|bonus|mono|stereo|explicit|clean|radio|acoustic|demo|single|album)\b/i;

/** True when every letter is Latin (punctuation, digits and spaces are script-neutral). */
const LATIN_ONLY = /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]*$/u;

function fold(s: string): string {
  let t = s.normalize('NFKC').toLowerCase();
  if (LATIN_ONLY.test(t)) t = t.normalize('NFD').replace(/\p{M}/gu, ''); // strip accents only for Latin text
  return t;
}

export function normalizeTitle(title: string | undefined): string {
  if (!title) return '';
  let t = fold(title).replace(/&/g, ' and ');
  t = t.replace(/[([{][^)\]}]*[)\]}]/g, (m) => (NOISE.test(m) ? ' ' : m));
  t = t.replace(/\s[-–—]\s.*$/u, (m) => (NOISE.test(m) ? '' : m));
  t = t.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  return t;
}

/** Artist string -> ordered list of normalised individual artist names. */
export function normalizeArtists(artist: string | undefined): string[] {
  if (!artist) return [];
  const t = fold(artist).replace(/\b(feat\.?|ft\.?|featuring|with)\b/g, ',');
  return t
    .split(/[,;/&]|\sx\s|\sand\s/u)
    .map((p) => p.replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

export function normalizeAlbum(album: string | undefined): string {
  return album ? normalizeTitle(album) : '';
}

/** Stable key for "the same track" (title + primary artist + album). Null when there is no usable title. */
export function trackKeyOf(meta: { title?: string; artist?: string; album?: string }): string | null {
  const title = normalizeTitle(meta.title);
  if (!title) return null;
  const artists = normalizeArtists(meta.artist);
  return `${title}|${artists[0] ?? ''}|${normalizeAlbum(meta.album)}`;
}

/**
 * Version tags that change WHICH recording a lyric belongs to (a live take, a remix, an acoustic cut...). They are read
 * only from bracketed or " - " suffix segments, so a title such as "Live and Let Die" is not misread as a live version.
 * Explicit / clean / remaster / radio edit are deliberately NOT tags: they share the same words and timing class.
 */
const VERSION_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ['live', /\b(live|en vivo|unplugged)\b/i],
  ['remix', /\b(remix|rmx|rework|bootleg|flip|vip)\b/i],
  ['acoustic', /\b(acoustic|stripped|piano version)\b/i],
  ['instrumental', /\b(instrumental|karaoke|backing track)\b/i],
  ['cover', /\b(cover|covered by|tribute|made famous by|originally performed by)\b/i], // 3.2.0: another artist's recording is not this song's timing
  ['demo', /\b(demo|early version)\b/i],
  ['sped-up', /\b(sped up|speed up|nightcore)\b/i],
  ['slowed', /\b(slowed|slowed down|reverb)\b/i],
];

export function versionTags(title: string | undefined): string[] {
  if (!title) return [];
  const t = title.normalize('NFKC');
  const segments = [...t.matchAll(/[([{]([^)\]}]*)[)\]}]/gu)].map((m) => m[1]);
  const dash = /\s[-–—]\s(.*)$/u.exec(t);
  if (dash) segments.push(dash[1]);
  const found = new Set<string>();
  for (const seg of segments) for (const [tag, re] of VERSION_PATTERNS) if (re.test(seg)) found.add(tag);
  return [...found].sort();
}

export type MatchConfidence = 'high' | 'medium' | 'low';

/** high: safe to apply automatically. medium: plausible, the user must confirm. low: weak, shown only as a last resort. */
export function matchConfidence(m: MatchScore): MatchConfidence {
  if (m.strong) return 'high';
  return m.score >= 0.7 && !m.reasons.includes('artist-differs') ? 'medium' : 'low';
}

function dice(a: string, b: string): number {
  const ta = a.split(' ').filter(Boolean);
  const tb = b.split(' ').filter(Boolean);
  if (!ta.length || !tb.length) return 0;
  const set = new Set(tb);
  const common = ta.filter((t) => set.has(t)).length;
  return (2 * common) / (ta.length + tb.length);
}

export type MatchReason = 'exact' | 'artist-differs' | 'title-only' | 'similar-title' | 'duration-mismatch' | 'version-differs';

export interface MatchScore {
  score: number;
  /** True only when title+artist agree and duration (if known on both sides) is compatible. */
  strong: boolean;
  reasons: MatchReason[];
}

export const AUTO_ACCEPT_SCORE = 0.9;
export const CANDIDATE_MIN_SCORE = 0.5;
/** Minimum score lead the best strong candidate needs over any other high-scoring candidate to be applied without asking. */
export const AUTO_LEAD_MARGIN = 0.05;

export function scoreMatch(track: LyricsMeta, candidate: LyricsMeta): MatchScore {
  return scoreInternal(track, candidate);
}

/**
 * `rawOut.raw` receives the UNCLAMPED score (0 when rejected early). 3.2.0 compared only the clamped score, so once title +
 * artist + a close duration reached 1.0 an album match (+0.05) vanished and two releases tied forever. Ranking and the
 * "clearly ahead" test now use the raw value; the public score stays clamped to 0..1.
 */
function scoreInternal(track: LyricsMeta, candidate: LyricsMeta, rawOut?: { raw: number }): MatchScore {
  const reasons: MatchReason[] = [];
  const t1 = normalizeTitle(track.title);
  const t2 = normalizeTitle(candidate.title);
  if (!t1 || !t2) return { score: 0, strong: false, reasons };

  let score = 0;
  let titleExact = false;
  if (t1 === t2) {
    score += 0.6;
    titleExact = true;
  } else {
    const d = dice(t1, t2);
    if (d < 0.8) return { score: 0, strong: false, reasons };
    score += 0.5 * d;
    reasons.push('similar-title');
  }

  const a1 = normalizeArtists(track.artist);
  const a2 = normalizeArtists(candidate.artist);
  let artistAgrees = false;
  if (a1.length && a2.length) {
    if (a1.some((x) => a2.includes(x))) {
      score += 0.3;
      artistAgrees = true;
    } else {
      // Both artists known and different: never a match on title alone.
      return { score: 0, strong: false, reasons: ['artist-differs'] };
    }
  } else {
    score += 0.1;
    reasons.push('title-only');
  }

  const al1 = normalizeAlbum(track.album);
  const al2 = normalizeAlbum(candidate.album);
  if (al1 && al2 && al1 === al2) score += 0.05;

  let durationOk = true;
  if (track.durationMs && candidate.durationMs) {
    const delta = Math.abs(track.durationMs - candidate.durationMs) / 1000;
    if (delta <= 3) score += 0.1;
    else if (delta <= 10) score += 0.05;
    else {
      score -= 0.3;
      durationOk = false;
      reasons.push('duration-mismatch');
    }
  }
  let versionOk = true;
  const v1 = versionTags(track.title).join(',');
  const v2 = versionTags(candidate.title).join(',');
  if (v1 !== v2) {
    score -= 0.25; // a live/remix/acoustic recording is a different song for lyric timing: never auto-accept
    versionOk = false;
    reasons.push('version-differs');
  }
  if (rawOut) rawOut.raw = Math.round(score * 100) / 100;
  score = Math.round(Math.max(0, Math.min(1, score)) * 100) / 100; // avoid float noise (0.6 + 0.3 !== 0.9)
  const strong = titleExact && artistAgrees && durationOk && versionOk && score >= AUTO_ACCEPT_SCORE;
  if (strong) reasons.push('exact');
  return { score, strong, reasons };
}

export interface Scored<T> {
  item: T;
  match: MatchScore;
}

export type MatchOutcome<T> =
  | { status: 'match'; best: Scored<T> }
  | { status: 'choose'; candidates: Scored<T>[] }
  | { status: 'none' };

/**
 * Ranks candidates (score desc, then title/id for determinism). One strong, unambiguous candidate is auto-accepted;
 * anything weaker or ambiguous is returned for the user to choose from. Nothing is silently guessed.
 */
export interface MatchOptions {
  autoAcceptScore?: number;
  candidateMinScore?: number;
}

export function matchTrack<T extends { id: string; meta: LyricsMeta; synced?: boolean }>(track: LyricsMeta, candidates: readonly T[], opts: MatchOptions = {}): MatchOutcome<T> {
  const minScore = opts.candidateMinScore ?? CANDIDATE_MIN_SCORE;
  const autoScore = opts.autoAcceptScore ?? AUTO_ACCEPT_SCORE;
  const ranked = candidates
    .map((item) => {
      const out = { raw: 0 };
      return { item, match: scoreInternal(track, item.meta, out), raw: out.raw };
    })
    .filter((s) => s.match.score >= minScore)
    .sort((a, b) => b.raw - a.raw || b.match.score - a.match.score || (b.item.synced ? 1 : 0) - (a.item.synced ? 1 : 0) || a.item.id.localeCompare(b.item.id));
  if (ranked.length === 0) return { status: 'none' };
  const scored: Scored<T>[] = ranked.map(({ item, match }) => ({ item, match }));
  const best = scored[0];
  const lead = (i: number): number => Math.round((ranked[0].raw - ranked[i].raw) * 100) / 100; // rounded: 0.95 vs 0.9 must count as 0.05
  // Accept automatically only when the top candidate is strong AND clearly ahead of every other plausible one (3.2.0:
  // "clearly" = a closer duration or an album match, i.e. a real score lead). Ties and near-ties are never guessed.
  if (best.match.strong && best.match.score >= autoScore && scored.slice(1).every((o, i) => o.match.score < autoScore || lead(i + 1) >= AUTO_LEAD_MARGIN)) {
    return { status: 'match', best };
  }
  return { status: 'choose', candidates: scored.slice(0, 6) };
}
