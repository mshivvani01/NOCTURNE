import type { RemoteLyricsProvider } from '../remoteProvider';
import { createLrclibProvider } from './lrclibProvider';
import { createMusixmatchProvider, MUSIXMATCH_PENDING_OBLIGATIONS } from './musixmatchProvider';
import type { ProviderEnv } from './providerConfig';

/**
 * Registry of online lyrics providers compiled into this build (main process).
 *
 * Two adapters are registered, BOTH DORMANT unless the operator supplies an explicit enable switch, a written
 * authorization reference and (for Musixmatch) an API key - see docs/PROVIDER-AUTHORIZATION-3.3.0.md. Nothing is enabled
 * by default, so a stock install sends nothing anywhere and no provider is claimed to be authorised.
 *
 * 3.3.0: Musixmatch additionally stays dormant for as long as this build lacks the display obligations of its terms
 * (tracking script, "powered by" image + backlink). That gate lives HERE, not in the adapter, so the adapter stays
 * testable and the production registry cannot be switched on by configuration alone.
 */
export function createRemoteProviders(env: ProviderEnv = process.env, pendingMusixmatch: readonly string[] = MUSIXMATCH_PENDING_OBLIGATIONS): RemoteLyricsProvider[] {
  return [withObligations(createMusixmatchProvider(env), pendingMusixmatch), createLrclibProvider(env)];
}

/** Wraps a provider so it reports itself unconfigured ('obligations-pending') while `pending` is non-empty. Same object shape otherwise. */
export function withObligations(inner: RemoteLyricsProvider, pending: readonly string[]): RemoteLyricsProvider {
  if (pending.length === 0) return inner;
  return {
    id: inner.id,
    displayName: inner.displayName,
    authorization: inner.authorization,
    dataTransmitted: inner.dataTransmitted,
    attribution: inner.attribution,
    synced: inner.synced,
    wordTimestamps: inner.wordTimestamps,
    priority: inner.priority,
    cachePolicy: inner.cachePolicy,
    obligationsPending: () => pending,
    // Not configured => never asked (LyricsService only calls configured providers). A disabled/unlicensed provider keeps its own,
    // more basic reason; 'obligations-pending' is reported only once everything the operator controls is in place.
    isConfigured: () => false,
    dormantReason: () => inner.dormantReason?.() ?? 'obligations-pending',
    search: (q, s) => inner.search(q, s),
    load: (id, s) => inner.load(id, s),
  };
}
