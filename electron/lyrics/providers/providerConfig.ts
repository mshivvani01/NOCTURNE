/**
 * Environment-based provider configuration (main process only; the renderer never sees any of it).
 *
 * AUTHORIZATION GATE:
 *  - Musixmatch (commercial/keyed): requires explicit enable ("1"), written-authorization reference (8+ chars),
 *    API key, AND implemented display obligations.
 *  - LRCLIB (open anonymous public API per https://lrclib.net/docs): enabled by default in V4.0.0 with client
 *    User-Agent identification; can be disabled via NOCTURNE_LRCLIB_ENABLED=0 or in Settings.
 */
export type ProviderEnv = Readonly<Record<string, string | undefined>>;
export type DormantReason = 'disabled' | 'permission-required' | 'credentials-required';

export interface ProviderConfig {
  enabled: boolean;
  authorizationRef?: string;
  apiKey?: string;
  userAgent?: string;
}

const trim = (v: string | undefined, max: number): string | undefined => {
  // eslint-disable-next-line no-control-regex
  const t = v?.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return t ? t.slice(0, max) : undefined;
};

export function readConfig(env: ProviderEnv, prefix: 'LRCLIB' | 'MUSIXMATCH'): ProviderConfig {
  const k = (n: string): string | undefined => env[`NOCTURNE_${prefix}_${n}`];
  const ref = trim(k('AUTH_REF'), 300);
  return {
    enabled: k('ENABLED') === '1',
    authorizationRef: ref && ref.length >= 8 ? ref : undefined,
    apiKey: trim(k('API_KEY'), 200),
    userAgent: trim(k('USER_AGENT'), 200),
  };
}

/** LRCLIB is openly accessible without an API key per https://lrclib.net/docs; enabled unless explicitly set to '0'. */
export function readLrclibConfig(env: ProviderEnv): { enabled: boolean; userAgent?: string } {
  const rawEnabled = env.NOCTURNE_LRCLIB_ENABLED;
  return {
    enabled: rawEnabled !== '0',
    userAgent: trim(env.NOCTURNE_LRCLIB_USER_AGENT, 200),
  };
}

export function dormantReason(c: ProviderConfig, needsKey: boolean): DormantReason | null {
  if (!c.enabled) return 'disabled';
  if (!c.authorizationRef) return 'permission-required';
  if (needsKey && !c.apiKey) return 'credentials-required';
  return null;
}

/** 4.0.0: product token sent as User-Agent. A test asserts it matches package.json so it cannot drift. */
export const APP_USER_AGENT_PRODUCT = 'NOCTURNE/6.1.1';
