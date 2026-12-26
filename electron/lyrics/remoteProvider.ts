import type { LyricsFailureCode, RemoteCandidate } from './lyricsProtocol';

/**
 * A server-side (main process) lyrics source. ONLY providers whose terms authorise NOCTURNE's use may implement this
 * (see docs/LYRICS-PROVIDERS-1.7.md). Providers receive a SafeQuery (title/artist/album/duration) and nothing else.
 * They are the only code allowed to open network connections, and they hold any API credentials (never the renderer).
 */
export interface SafeQuery {
  title: string;
  artist?: string;
  album?: string;
  durationMs?: number;
}

export class RemoteProviderError extends Error {
  constructor(
    readonly code: LyricsFailureCode,
    readonly retryAfterMs?: number,
  ) {
    super(code);
    this.name = 'RemoteProviderError';
  }
}

export interface RemoteLyricsText {
  kind: 'lrc' | 'txt';
  text: string;
  attribution?: string;
  /** 3.3.0: rights-holder line the provider requires next to the lyrics (Musixmatch `lyrics_copyright`). Shown verbatim. */
  copyright?: string;
  /** 3.3.0: provider-supplied https link back to the lyric's page. Shown as TEXT only; never opened or fetched by NOCTURNE. */
  backlinkUrl?: string;
}

export interface RemoteLyricsProvider {
  readonly id: string; // /^[a-z0-9][a-z0-9-]{0,39}$/
  readonly displayName: string;
  /** Documented basis on which this provider may be used. 'authorized' alone is not enough: cite the agreement. */
  readonly authorization: 'licensed' | 'authorized';
  readonly dataTransmitted: string;
  readonly attribution?: string;
  readonly synced: boolean;
  readonly wordTimestamps: boolean;
  /** Lower runs first. */
  readonly priority: number;
  /** What the provider's terms allow us to keep. Default (omitted) = never store lyric text. */
  readonly cachePolicy?: { metadataTtlMs: number; textTtlMs: number; persist: boolean };
  /** False when credentials/agreement are missing: the provider is then skipped silently. */
  isConfigured(): boolean;
  /** Why an unconfigured provider is dormant (for Settings). Optional; never include secrets. */
  dormantReason?(): 'disabled' | 'permission-required' | 'credentials-required' | 'obligations-pending' | null;
  /**
   * 3.3.0: display/contract obligations this BUILD does not implement yet. While non-empty the provider stays dormant
   * even if configuration and credentials are present (see providers/index.ts). Empty/undefined = nothing outstanding.
   */
  obligationsPending?(): readonly string[];
  search(query: SafeQuery, signal: AbortSignal): Promise<RemoteCandidate[]>;
  load(id: string, signal: AbortSignal): Promise<RemoteLyricsText | null>;
}
