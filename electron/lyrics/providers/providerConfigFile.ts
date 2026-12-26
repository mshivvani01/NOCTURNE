import { existsSync, readFileSync, statSync } from 'node:fs';
import type { ProviderEnv } from './providerConfig';

/**
 * 3.2.0: optional provider configuration FILE (main process only), so a packaged Windows install - which has no
 * practical way to set environment variables for a Start-menu launch - can still be configured by an operator who
 * actually holds a provider agreement.
 *
 * This is NOT a new way past the authorization gate. The file is translated into exactly the same NOCTURNE_* variables
 * and then goes through readConfig()/dormantReason(): an explicit `enabled: true`, a written-authorization reference
 * (8+ characters) and, for Musixmatch, an API key are still ALL required. Real environment variables win over the file.
 * Nothing is created automatically; a missing, oversized, malformed or non-regular file simply configures nothing.
 * The content (which may hold an API key) is never logged and never leaves the main process.
 *
 * File: <userData>/lyrics-providers.json
 *   { "lrclib":      { "enabled": true, "authorizationRef": "...", "userAgent": "..." },
 *     "musixmatch":  { "enabled": true, "authorizationRef": "...", "apiKey": "..." } }
 */
export const PROVIDER_CONFIG_FILE = 'lyrics-providers.json';
export const MAX_CONFIG_BYTES = 16 * 1024;

const PROVIDERS = [
  ['lrclib', 'LRCLIB'],
  ['musixmatch', 'MUSIXMATCH'],
] as const;

const plain = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null);

/** Pure: JSON text -> NOCTURNE_* variables. Unknown keys/providers and wrongly typed values are ignored. */
export function parseProviderConfigFile(text: string): Record<string, string> {
  let root: Record<string, unknown> | null;
  try {
    root = plain(JSON.parse(text));
  } catch {
    return {};
  }
  const out: Record<string, string> = {};
  if (!root) return out;
  for (const [key, prefix] of PROVIDERS) {
    const p = plain(root[key]);
    if (!p) continue;
    if (p.enabled === true) out[`NOCTURNE_${prefix}_ENABLED`] = '1'; // only the boolean true; "yes"/1/"true" do not enable
    if (typeof p.authorizationRef === 'string') out[`NOCTURNE_${prefix}_AUTH_REF`] = p.authorizationRef;
    if (typeof p.apiKey === 'string') out[`NOCTURNE_${prefix}_API_KEY`] = p.apiKey;
    if (typeof p.userAgent === 'string') out[`NOCTURNE_${prefix}_USER_AGENT`] = p.userAgent;
  }
  return out;
}

export interface FileDeps {
  exists?: (path: string) => boolean;
  size?: (path: string) => number | null;
  read?: (path: string) => string;
}

/** Reads the file defensively. Any problem (missing, too large, unreadable) yields {} - never an exception. */
export function readProviderConfigFile(path: string, deps: FileDeps = {}): Record<string, string> {
  try {
    const exists = deps.exists ?? existsSync;
    if (!exists(path)) return {};
    const size = (deps.size ?? ((p: string) => (statSync(p).isFile() ? statSync(p).size : null)))(path);
    if (size === null || size > MAX_CONFIG_BYTES) return {};
    return parseProviderConfigFile((deps.read ?? ((p: string) => readFileSync(p, 'utf8')))(path));
  } catch {
    return {};
  }
}

/** File values first, then real environment variables on top (the environment wins). */
export function mergeProviderEnv(fileValues: Record<string, string>, env: ProviderEnv): ProviderEnv {
  const merged: Record<string, string | undefined> = { ...fileValues };
  for (const [k, v] of Object.entries(env)) if (k.startsWith('NOCTURNE_') && v !== undefined) merged[k] = v;
  return merged;
}
