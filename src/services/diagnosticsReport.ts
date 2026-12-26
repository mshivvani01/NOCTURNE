import type { ClockDiagnostics } from '../engine/playbackClock';
import type { MusicViewState } from './musicSession';

/**
 * Diagnostics report builder (2.0.0). Every field that cannot be measured is the string 'unavailable' - values are
 * never invented. The report contains NO lyrics text, no file paths, no secrets; track title/artist are included
 * only when `includeTrack` is true (default false for the exported file).
 */
export const UNAVAILABLE = 'unavailable';
export type Val = string | number | boolean;

export interface DiagnosticsInput {
  state: MusicViewState;
  clock: ClockDiagnostics | null;
  lastSmtcUpdateAt: number | null;
  /** Monotonic now (same clock as lastSmtcUpdateAt). */
  now: number;
  providers: { id: string; displayName: string; configured: boolean; state: string; authorization: string }[] | null;
  /** Measured by the render loop (frameMeter.ts); null when the loop is not running or has no data yet. */
  render: { running: boolean; fps: number | null; worstFrameMs: number | null; idle: boolean; visibleWords: number | null; particles: number | null } | null;
  appVersion: string;
}

export interface DiagnosticsReport {
  generatedAt: string;
  appVersion: string;
  media: Record<string, Val>;
  clock: Record<string, Val>;
  lyrics: Record<string, Val>;
  constellation: Record<string, Val>;
  providers: Record<string, Val>[];
}

const v = <T extends Val>(x: T | null | undefined): Val => (x === null || x === undefined ? UNAVAILABLE : x);
const ms = (x: number | null | undefined): Val => (x === null || x === undefined || !Number.isFinite(x) ? UNAVAILABLE : `${Math.round(x)} ms`);

export function buildDiagnostics(i: DiagnosticsInput, opts: { includeTrack: boolean } = { includeTrack: false }): DiagnosticsReport {
  const { state, clock } = i;
  const info = state.media.info;
  const hasTrack = state.media.presence === 'active';
  const track = (x: string | undefined): Val => (!hasTrack ? UNAVAILABLE : opts.includeTrack ? v(x) : x ? 'present (hidden in export)' : UNAVAILABLE);
  const sinceUpdate = i.lastSmtcUpdateAt === null ? null : Math.max(0, i.now - i.lastSmtcUpdateAt);
  return {
    generatedAt: new Date().toISOString(),
    appVersion: i.appVersion,
    media: {
      source: state.source === 'music' ? 'media session' : 'built-in demo',
      sessionState: state.media.presence,
      spotifyDetected: state.media.presence === 'active' ? 'a Spotify session is active' : state.media.presence === 'unavailable' ? UNAVAILABLE : 'no Spotify session',
      activeSessionApp: hasTrack ? v(info?.app) : UNAVAILABLE,
      unavailableReason: v(state.media.reason),
      title: track(info?.title),
      artist: track(info?.artist),
      album: track(info?.album),
      playbackState: hasTrack ? state.media.status : UNAVAILABLE,
      lastMetadataUpdate: sinceUpdate === null ? UNAVAILABLE : `${Math.round(sinceUpdate / 1000)} s ago`,
    },
    clock: {
      status: clock ? clock.quality : UNAVAILABLE,
      lastConfirmedPosition: ms(clock?.lastConfirmedPositionMs),
      estimatedPosition: ms(clock?.estimatedPositionMs),
      trackDuration: ms(clock?.durationMs),
      lastCorrection: clock?.lastObserveKind ?? UNAVAILABLE,
      currentDrift: ms(clock?.lastDriftMs),
      pendingSlew: clock ? ms(clock.pendingSlewMs) : UNAVAILABLE,
      sinceLastReport: ms(clock?.sinceLastReportMs),
    },
    lyrics: {
      phase: state.lyrics.phase,
      discoveryState: state.lyrics.discovery,
      timingFormat: v(state.lyrics.timingMode),
      syncQuality: v(state.syncQuality),
      candidatesOffered: state.lyrics.candidates.length,
      note: v(state.lyrics.note),
      matchingConfidence: v(state.lyrics.matchConfidence),
      englishClassification: v(state.lyrics.languageClassification),
      suppressedSections: v(state.lyrics.suppressedSectionCount),
      latestProviderLatency: ms(state.lyrics.providerLatencyMs),
    },
    constellation: {
      renderLoop: i.render ? (i.render.running ? 'running' : 'stopped') : UNAVAILABLE,
      frameRate: i.render?.fps == null ? UNAVAILABLE : `${i.render.fps.toFixed(0)} fps${i.render.idle ? ' (idle: loop is deliberately limited to save power)' : ''}`,
      worstFrameGap: ms(i.render?.worstFrameMs),
      visibleWords: v(i.render?.visibleWords),
      particles: v(i.render?.particles),
      animationState: i.render ? (i.render.running ? (i.render.idle ? 'settled (idle)' : 'animating') : 'stopped') : UNAVAILABLE,
    },
    providers: (i.providers ?? []).map((p) => ({ id: p.id, name: p.displayName, configured: p.configured, state: p.state, authorization: p.authorization, lastRequestResult: UNAVAILABLE })),
  };
}

export function reportToText(r: DiagnosticsReport): string {
  const sec = (title: string, o: Record<string, Val>): string => `[${title}]\n${Object.entries(o).map(([k, val]) => `${k}: ${String(val)}`).join('\n')}`;
  return [
    `NOCTURNE diagnostics (redacted) - v${r.appVersion} - ${r.generatedAt}`,
    sec('media', r.media),
    sec('clock', r.clock),
    sec('lyrics', r.lyrics),
    sec('constellation', r.constellation),
    ...r.providers.map((p, n) => sec(`provider ${n + 1}`, p)),
  ].join('\n\n') + '\n';
}
