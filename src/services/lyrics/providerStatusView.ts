import type { ProviderHealth, RemoteProviderStatus } from '../../../electron/lyrics/lyricsProtocol';

/** Wording for why a provider is not active (3.3.0 adds 'obligations-pending'). Pure; used by Settings and tests. */
export const DORMANT_TEXT: Record<string, string> = {
  disabled: 'turned off by the app configuration',
  'permission-required': 'needs written permission from the provider',
  'credentials-required': 'needs credentials',
  'obligations-pending': 'blocked: this build does not yet implement the provider\u2019s display requirements',
  'not-configured': 'not configured',
};

const FAILURE_TEXT: Record<string, string> = {
  unavailable: 'service unavailable',
  timeout: 'no response in time',
  'rate-limited': 'rate limited',
  unauthorized: 'rejected the request (authorization)',
  error: 'unusable reply',
};

function ago(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`;
}

/** One honest line about what has been observed since the app started. Never claims health that was not observed. */
export function describeHealth(h: ProviderHealth, now: number): string {
  switch (h.status) {
    case 'idle':
      return 'No requests yet this session';
    case 'healthy':
      return h.lastOkAt ? `Working \u00b7 last answer ${ago(now - h.lastOkAt)}` : 'Working';
    case 'cooling-down':
      return `Paused after being rate limited${h.cooldownUntil ? ` \u00b7 retries in ${Math.max(1, Math.ceil((h.cooldownUntil - now) / 1000))}s` : ''}`;
    case 'degraded':
      return `Last ${h.consecutiveFailures === 1 ? 'request' : `${h.consecutiveFailures} requests`} failed: ${FAILURE_TEXT[h.lastFailureCode ?? 'error'] ?? 'error'}${h.lastFailureAt ? ` \u00b7 ${ago(now - h.lastFailureAt)}` : ''}`;
  }
}

/** Settings line for one provider: dormant reason, outstanding obligations, or observed health. */
export function providerSummary(p: RemoteProviderStatus, now: number): string[] {
  const lines: string[] = [];
  if (!p.configured) lines.push(DORMANT_TEXT[p.state] ?? 'not configured');
  for (const o of p.obligationsPending) lines.push(`Outstanding: ${o}`);
  if (p.configured) lines.push(describeHealth(p.health, now));
  return lines;
}
