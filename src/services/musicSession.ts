import { MAX_SONG_WORDS } from '../engine/lyricsTimelineEngine';
import type { LyricsTimelineEngine } from '../engine/lyricsTimelineEngine';
import type { LyricsCandidate } from '../providers/lyrics/types';
import type { LyricsCredit, LyricsKind, LyricsMeta, TimingMode } from '../types/lyrics';
import type { MediaEvent, MediaMetadataProvider, MediaSnapshot } from '../types/media';
import type { LyricsLibrary } from './lyrics/lyricsLibrary';
import { newEntryId } from './lyrics/lyricsLibrary';
import { enforceEnglishPolicy, UNSUPPORTED_LANGUAGE_MESSAGE } from './lyrics/languageDetector';
import { trackKeyOf } from './lyrics/trackMatcher';
import type { LyricsFailure, LyricsResolver, ResolveResult } from './lyrics/lyricsResolver';
import { transition } from './lyrics/discoveryState';
import type { DiscoveryEvent, DiscoveryState } from './lyrics/discoveryState';
import type { SettingsStore } from './settings';
import { EMPTY_SNAPSHOT, MediaTracker } from './media/mediaTracker';
import { PlaybackClock } from '../engine/playbackClock';
import type { ClockDiagnostics, ClockQuality } from '../engine/playbackClock';
import { buildTimeline } from './timeline/lyricsToTimeline';

export type LyricsPhase = 'idle' | 'loading' | 'ready' | 'choose' | 'missing' | 'unsupported-language' | 'instrumental' | 'not-configured' | 'unavailable' | 'error';
export type Source = 'demo' | 'music';

export interface LyricsState {
  phase: LyricsPhase;
  /** 1.7 state machine state (see discoveryState.ts). `phase` is kept for the existing UI/tests. */
  discovery: DiscoveryState;
  /** Why the lyrics source could not answer (phase 'unavailable'). */
  failure?: Exclude<LyricsFailure['code'], 'error'>;
  /** Why no online lookup happened (phase 'not-configured'). */
  notConfiguredReason?: 'not-configured' | 'disabled';
  title?: string;
  timingMode?: TimingMode;
  /** 3.3.0: source credit that must accompany retrieved lyrics (phase 'ready' only). */
  credit?: LyricsCredit;
  candidates: LyricsCandidate[];
  /** Set when the timeline cannot follow the player's position (e.g. no position exposed). */
  note?: string;
  /** V6.0 diagnostics: track match confidence, language classification, suppressed count, and provider latency. */
  matchConfidence?: string;
  languageClassification?: string;
  suppressedSectionCount?: number;
  providerLatencyMs?: number;
}

/** Health of the position clock while synced lyrics are shown (1.9). Absent when not applicable. */
export type SyncQuality = ClockQuality;

export interface MusicViewState {
  /** Position-clock health for synced lyrics: 'stale' = player stopped reporting, clock is extrapolating. */
  syncQuality?: SyncQuality;
  source: Source;
  media: MediaSnapshot;
  lyrics: LyricsState;
}

export interface MusicSessionDeps {
  timeline: LyricsTimelineEngine;
  provider: MediaMetadataProvider;
  resolver: LyricsResolver;
  library: LyricsLibrary;
  /** Persisted settings (automatic discovery switch, disabled providers). Optional: tests run without. */
  settings?: SettingsStore;
  /** Timer seam for the automatic retry after a temporary provider failure. */
  timers?: { set: (fn: () => void, ms: number) => unknown; clear: (handle: unknown) => void };
  /** Reloads the built-in demo sequence (idle, not started). */
  loadDemo: () => void;
  now?: () => number;
}

export interface ImportRequest {
  kind: LyricsKind;
  text: string;
  meta: LyricsMeta;
  paceWpm?: number;
  /** Associate the lyrics with the track that is playing right now (always used for it from then on). */
  useForCurrentTrack: boolean;
}

const IDLE_LYRICS: LyricsState = { phase: 'idle', discovery: 'IDLE', candidates: [] };

/** The clock already smooths drift, so the timeline re-seeks (re-flashes words) only for real jumps. */
const SYNC_FOLLOW_TOLERANCE_S = 0.35;
const RETRY_BASE_MS = 15_000;
const RETRY_MAX_MS = 120_000;
const RETRY_MAX_ATTEMPTS = 5;

/**
 * Orchestrates media metadata -> lyrics resolution -> word timeline. It owns no UI and no timers; it depends only
 * on injected collaborators, so the Windows provider is never coupled to the constellation engine.
 */
export class MusicSession {
  private tracker: MediaTracker;
  private readonly clock = new PlaybackClock();
  private state: MusicViewState = { source: 'demo', media: EMPTY_SNAPSHOT, lyrics: IDLE_LYRICS };
  private listeners = new Set<(s: MusicViewState) => void>();
  private unsubscribe: (() => void) | null = null;
  private requestId = 0;
  /** Key of the lookup currently running (duplicate searches for the same track are not started). */
  private inflightKey: string | null = null;
  private retryHandle: unknown = null;
  private retryAttempts = 0;
  private offSettings: (() => void) | null = null;
  private readonly now: () => number;

  constructor(private readonly deps: MusicSessionDeps) {
    this.now = deps.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    this.tracker = new MediaTracker((e) => this.onMediaEvent(e));
  }

  getState(): MusicViewState {
    return this.state;
  }

  /**
   * Optional diagnostics (1.9.1): last SMTC update, estimated vs last confirmed position, drift correction and the
   * playback state. Read-only and not shown anywhere in the normal UI.
   */
  getDiagnostics(): { lastSmtcUpdateAt: number | null; playbackState: string; clock: ClockDiagnostics } {
    const media = this.tracker.snapshot;
    return {
      lastSmtcUpdateAt: media.receivedAt > 0 ? media.receivedAt : null,
      playbackState: media.presence === 'active' ? media.status : media.presence,
      clock: this.clock.diagnostics(this.now()),
    };
  }

  subscribe(listener: (s: MusicViewState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  start(): void {
    if (this.unsubscribe) return;
    this.offSettings = this.deps.settings?.subscribe(() => this.onSettingsChanged()) ?? null;
    this.unsubscribe = this.deps.provider.subscribe((wire) => {
      try {
        this.tracker.push(wire, this.now());
      } catch (error) {
        console.error('[NOCTURNE] media update failed', error); // never crash the app over metadata
      }
    });
  }

  dispose(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    this.offSettings?.();
    this.offSettings = null;
    this.clearRetry();
    this.deps.resolver.cancel();
    this.requestId++;
    this.listeners.clear();
  }

  // ---- user actions -----------------------------------------------------------------

  returnToDemo(): void {
    this.requestId++;
    this.inflightKey = null;
    this.clearRetry();
    this.deps.resolver.cancel();
    this.deps.loadDemo();
    this.patch({ source: 'demo', lyrics: IDLE_LYRICS });
  }

  async chooseCandidate(candidate: LyricsCandidate): Promise<void> {
    const key = this.tracker.snapshot.trackKey;
    const id = ++this.requestId;
    this.clearRetry();
    this.setLyrics('loading', 'LOAD_STARTED', { title: this.state.lyrics.title });
    const result = await this.deps.resolver.loadCandidate(candidate);
    if (id !== this.requestId || key !== this.tracker.snapshot.trackKey) return;
    if (result.status === 'ready' && key) this.deps.library.associate(candidate.id, key); // remember the explicit choice
    this.applyResult(result);
  }

  /** Saves imported lyrics to the local library and re-resolves the current track. */
  async importLyrics(req: ImportRequest): Promise<{ ok: true } | { ok: false; error: string }> {
    if (!req.meta.title?.trim()) return { ok: false, error: 'Enter a song title so the lyrics can be matched.' };
    const policy = enforceEnglishPolicy(req.text, req.kind, {
      englishOnly: Boolean(this.deps.settings?.get().englishOnly),
    });
    if (policy.status !== 'ready') {
      return { ok: false, error: UNSUPPORTED_LANGUAGE_MESSAGE };
    }
    const textToStore = policy.text;
    const newKey = trackKeyOf({ title: req.meta.title, artist: req.meta.artist, album: req.meta.album });
    // Re-importing lyrics for the same song replaces the old entry (no duplicate files), keeping explicit associations.
    const existing = newKey ? this.deps.library.list().find((e) => trackKeyOf(e.meta) === newKey) : undefined;
    const entryId = existing?.id ?? newEntryId();
    const stored = this.deps.library.put({
      id: entryId,
      kind: req.kind,
      text: textToStore,
      meta: { title: req.meta.title.trim(), artist: req.meta.artist?.trim() || undefined, album: req.meta.album?.trim() || undefined, durationMs: req.meta.durationMs },
      paceWpm: req.paceWpm,
      trackKeys: existing?.trackKeys ?? [],
      addedAt: Date.now(),
    });
    if (!stored.ok) return stored;
    const key = this.tracker.snapshot.trackKey;
    if (req.useForCurrentTrack && key) this.deps.library.associate(entryId, key);
    if (this.tracker.snapshot.presence === 'active') void this.resolveCurrent(true);
    return { ok: true };
  }

  // ---- media events -----------------------------------------------------------------

  private onMediaEvent(e: MediaEvent): void {
    switch (e.type) {
      case 'track-change':
        this.patch({ media: e.snapshot });
        this.onTrackChange();
        break;
      case 'session-lost':
        if (e.snapshot.presence === 'no-metadata') {
          // The session exists but identifies no song: the previous song's lyrics must not stay on screen.
          this.requestId++;
          this.inflightKey = null;
          this.clearRetry();
          this.deps.resolver.cancel();
          this.deps.timeline.clear();
          this.patch({ media: e.snapshot, source: 'music', lyrics: IDLE_LYRICS });
          break;
        }
        // Session gone (player closed): keep the constellation exactly as it is; only stop the clock.
        if (this.state.source === 'music') this.deps.timeline.pause();
        this.patch({ media: e.snapshot });
        break;
      case 'status-change':
      case 'position':
      case 'presence-change':
        this.patch({ media: e.snapshot });
        this.applySync();
        break;
    }
  }

  private onTrackChange(): void {
    this.clock.reset(); // the previous track's position must never carry over
    this.clearRetry();
    this.inflightKey = null; // a track-change event is an explicit new detection: always search
    // The previous song's lyrics (or startup demo) must never linger when a Spotify track is active.
    this.deps.timeline.clear();
    if (this.state.source !== 'music') this.patch({ source: 'music' });
    if (!this.tracker.snapshot.info?.title) {
      this.setLyrics('idle', 'TRACK_DETECTING');
      return;
    }
    void this.resolveCurrent(false);
  }

  /** Re-runs discovery for the current track (e.g. after settings changed). Never starts a duplicate of a running lookup. */
  refresh(): void {
    if (this.tracker.snapshot.presence === 'active') void this.resolveCurrent(false);
  }

  /** Called when connectivity returns: retries only if the last attempt failed because a provider was unavailable. */
  retryIfUnavailable(): void {
    if (this.state.lyrics.discovery === 'UNAVAILABLE' && this.tracker.snapshot.presence === 'active') {
      this.clearRetry();
      void this.resolveCurrent(true);
    }
  }

  private onSettingsChanged(): void {
    if (this.tracker.snapshot.presence !== 'active' || !this.tracker.snapshot.info?.title) return;
    this.clearRetry();
    this.inflightKey = null;
    if (this.state.source === 'music') this.deps.timeline.clear(); // lyrics from a source that was just switched off must not stay
    void this.resolveCurrent(true);
  }

  private async resolveCurrent(force: boolean): Promise<void> {
    const snap = this.tracker.snapshot;
    const info = snap.info;
    if (!info?.title) {
      this.setLyrics('idle', snap.presence === 'active' ? 'TRACK_DETECTING' : 'RESET');
      return;
    }
    const key = snap.trackKey;
    if (!force && key !== null && this.inflightKey === key) return; // duplicate search for the same track
    this.inflightKey = key;
    const id = ++this.requestId;
    this.setLyrics('loading', 'SEARCH_STARTED');
    const meta: LyricsMeta = { title: info.title, artist: info.artist, album: info.album, durationMs: info.durationMs };
    let result: ResolveResult;
    try {
      result = await this.deps.resolver.resolve(meta);
    } catch (error) {
      console.error('[NOCTURNE] lyrics resolution failed', error);
      result = { status: 'error', message: 'Lyrics are temporarily unavailable.' };
    }
    if (id !== this.requestId || key !== this.tracker.snapshot.trackKey) return; // stale: the song changed meanwhile
    this.inflightKey = null;
    this.applyResult(result);
  }

  private applyResult(result: ResolveResult): void {
    switch (result.status) {
      case 'stale':
        return;
      case 'choose':
        this.setLyrics('choose', 'MATCHES_FOUND', { candidates: result.candidates });
        this.clearForActiveSession();
        return;
      case 'missing':
        this.setLyrics('missing', 'NOT_FOUND');
        this.clearForActiveSession();
        return;
      case 'unsupported-language':
        this.setLyrics('unsupported-language', 'UNSUPPORTED_LANGUAGE');
        this.clearForActiveSession();
        return;
      case 'instrumental':
        this.setLyrics('instrumental', 'INSTRUMENTAL_TRACK');
        this.clearForActiveSession();
        return;
      case 'not-configured':
        this.setLyrics('not-configured', 'PROVIDER_NOT_CONFIGURED', { notConfiguredReason: result.reason });
        this.clearForActiveSession();
        return;
      case 'unavailable':
        this.setLyrics('unavailable', 'PROVIDER_UNAVAILABLE', { failure: result.failure.code === 'unavailable' || result.failure.code === 'error' ? 'unavailable' : result.failure.code });
        this.clearForActiveSession();
        this.scheduleRetry(result.failure);
        return;
      case 'error':
        this.setLyrics('error', 'FAILED');
        this.clearForActiveSession();
        return;
      case 'ready': {
        this.clearRetry();
        let doc = result.document;
        const policy = enforceEnglishPolicy(doc.text, doc.kind, {
          englishOnly: Boolean(this.deps.settings?.get().englishOnly),
        });
        if (policy.status === 'instrumental') {
          this.setLyrics('instrumental', 'INSTRUMENTAL_TRACK');
          this.clearForActiveSession();
          return;
        }
        if (policy.status === 'unsupported-language' || policy.status === 'ambiguous') {
          this.setLyrics('unsupported-language', 'UNSUPPORTED_LANGUAGE');
          this.clearForActiveSession();
          return;
        }
        if (policy.text !== doc.text) {
          doc = { ...doc, text: policy.text };
        }
        const built = buildTimeline(doc, { durationMs: this.tracker.snapshot.info?.durationMs });
        if (!built.ok) {
          this.setLyrics('error', 'FAILED', { note: built.errors[0] });
          this.clearForActiveSession();
          return;
        }
        this.state = { ...this.state, source: 'music' }; // set first so the load event already sees music mode
        this.deps.timeline.setSpeed(1);
        const loaded = this.deps.timeline.load({
          id: doc.id,
          title: doc.meta.title ?? 'Lyrics',
          words: built.words,
          groups: built.groups,
          maxWords: MAX_SONG_WORDS,
        });
        if (!loaded.ok) {
          this.setLyrics('error', 'FAILED');
          this.clearForActiveSession();
          return;
        }
        const suppressedCount = Math.max(0, policy.detection.nonEnglishLineCount);
        const matchConf = `${Math.round(result.candidate.match.score * 100)}% (${result.candidate.match.strong ? 'high' : 'manual'})`;
        const langClass = `${policy.detection.classification} (${Math.round(policy.detection.confidence * 100)}%)`;
        this.setLyrics(
          'ready',
          'LYRICS_READY',
          {
            title: doc.meta.title,
            timingMode: built.timingMode,
            matchConfidence: matchConf,
            languageClassification: langClass,
            suppressedSectionCount: suppressedCount,
            ...(result.providerLatencyMs !== undefined ? { providerLatencyMs: result.providerLatencyMs } : {}),
            ...(doc.credit ? { credit: doc.credit } : {}),
          },
          { source: 'music' },
        );
        this.applySync();
      }
    }
  }

  // ---- state machine + retry --------------------------------------------------------

  /**
   * Applies a lyrics state change through the discovery state machine. An event that is not valid from the current
   * state is rejected (logged, nothing changes), so the UI can never show an impossible sequence.
   */
  private setLyrics(phase: LyricsPhase, event: DiscoveryEvent, extra: Partial<LyricsState> = {}, more: Partial<MusicViewState> = {}): void {
    const next = transition(this.state.lyrics.discovery, event);
    if (next === null) {
      console.warn(`[NOCTURNE] ignored invalid lyrics transition ${this.state.lyrics.discovery} -> ${event}`);
      return;
    }
    this.patch({ ...more, lyrics: { candidates: [], ...extra, phase, discovery: next } });
  }

  private scheduleRetry(failure: LyricsFailure): void {
    this.clearRetry(false);
    if (this.retryAttempts >= RETRY_MAX_ATTEMPTS) return;
    const delay = Math.min(RETRY_MAX_MS, failure.retryAfterMs ?? RETRY_BASE_MS * 2 ** this.retryAttempts);
    this.retryAttempts++;
    const set = this.deps.timers?.set ?? ((fn: () => void, ms: number) => setTimeout(fn, ms));
    this.retryHandle = set(() => {
      this.retryHandle = null;
      if (this.state.lyrics.discovery === 'UNAVAILABLE' && this.tracker.snapshot.presence === 'active') void this.resolveCurrent(true);
    }, delay);
  }

  private clearRetry(resetAttempts = true): void {
    if (this.retryHandle !== null) {
      const clear = this.deps.timers?.clear ?? ((h: unknown) => clearTimeout(h as ReturnType<typeof setTimeout>));
      clear(this.retryHandle);
      this.retryHandle = null;
    }
    if (resetAttempts) this.retryAttempts = 0;
  }

  /** V5.0: During an active Spotify session, never fall back to demo lyrics; clear the constellation instead. */
  private clearForActiveSession(): void {
    this.deps.timeline.clear();
    if (this.state.source !== 'music') this.patch({ source: 'music' });
  }

  /** Aligns the word clock with the player. Synced lyrics follow the position; unsynchronized text only follows play/pause. */
  private applySync(): void {
    const { source, lyrics, media } = this.state;
    if (source !== 'music' || lyrics.phase !== 'ready' || !this.deps.timeline.hasWords()) return;
    if (media.presence !== 'active') return;
    const playing = media.status === 'playing';
    if (lyrics.timingMode === 'unsynchronized') {
      this.deps.timeline.freeRun(playing);
      return;
    }
    const at = this.now();
    this.clock.observe({ positionMs: media.positionMs, durationMs: media.info?.durationMs, playing, trackKey: media.trackKey, at: media.receivedAt });
    const reading = this.clock.read(at);
    const pos = reading.positionMs;
    if (pos === null) {
      this.deps.timeline.freeRun(playing);
      const note = 'Playback position unavailable: lyrics are not synchronized.';
      if (lyrics.note !== note || this.state.syncQuality !== 'unavailable') this.patch({ lyrics: { ...lyrics, note }, syncQuality: 'unavailable' });
      return;
    }
    if (lyrics.note || this.state.syncQuality !== reading.quality) this.patch({ lyrics: lyrics.note ? { ...lyrics, note: undefined } : lyrics, syncQuality: reading.quality });
    const offsetMs = this.deps.settings?.get().timingOffsetMs ?? 0;
    const adjustedPos = Math.max(0, pos + offsetMs);
    this.deps.timeline.syncTo(adjustedPos / 1000, playing, SYNC_FOLLOW_TOLERANCE_S);
  }

  private patch(p: Partial<MusicViewState>): void {
    this.state = { ...this.state, ...p };
    for (const l of [...this.listeners]) {
      try {
        l(this.state);
      } catch (error) {
        console.error('[NOCTURNE] music listener error', error);
      }
    }
  }
}
