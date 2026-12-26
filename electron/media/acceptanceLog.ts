import fs from 'node:fs';
import path from 'node:path';
import type { HelperLifecycleEvent } from './windowsMediaProvider';
import type { MediaWireState } from './mediaProtocol';

/**
 * 3.1.0 - OPT-IN evidence log for the Windows acceptance harness (acceptance/windows).
 *
 * OFF by default. It is enabled only when the environment variable NOCTURNE_ACCEPTANCE_LOG names an absolute path
 * ending in `.jsonl`. When enabled it appends one JSON object per line with an epoch-millisecond timestamp:
 *   - app events (start, quit) with NOCTURNE's own pid,
 *   - helper lifecycle events (see HelperLifecycleEvent; helper pid, exit code, retry delays),
 *   - sanitised media states exactly as the renderer would receive them (this includes track title/artist, which is
 *     why it is opt-in: a person running an acceptance test chooses to write them to a local file).
 * Nothing is sent anywhere. It never reads Spotify, never signals a process, and a write failure is swallowed.
 */
export const ACCEPTANCE_LOG_ENV = 'NOCTURNE_ACCEPTANCE_LOG';
/** Hard cap so a forgotten variable cannot fill a disk. */
export const ACCEPTANCE_LOG_MAX_BYTES = 20 * 1024 * 1024;

export interface AcceptanceLogger {
  readonly path: string;
  app(event: 'start' | 'quit', extra?: Record<string, unknown>): void;
  lifecycle(e: HelperLifecycleEvent): void;
  state(s: MediaWireState): void;
}

export interface AcceptanceLogDeps {
  append?: (file: string, data: string) => void;
  now?: () => number;
  pid?: number;
}

/** Returns the validated log path, or null when logging is not requested / the value is not acceptable. */
export function resolveAcceptanceLogPath(value: string | undefined): string | null {
  if (!value) return null;
  if (!path.isAbsolute(value) && !path.win32.isAbsolute(value)) return null;
  if (!/\.jsonl$/i.test(value)) return null;
  if (value.includes('\0')) return null;
  return value;
}

export function createAcceptanceLogger(env: NodeJS.ProcessEnv, deps: AcceptanceLogDeps = {}): AcceptanceLogger | null {
  const file = resolveAcceptanceLogPath(env[ACCEPTANCE_LOG_ENV]);
  if (!file) return null;
  const append = deps.append ?? ((f: string, d: string) => fs.appendFileSync(f, d, 'utf8'));
  const now = deps.now ?? Date.now;
  const pid = deps.pid ?? process.pid;
  let bytes = 0;
  let capped = false;
  const write = (kind: string, body: Record<string, unknown>): void => {
    if (capped) return;
    const t = now();
    const text = JSON.stringify({ t, iso: new Date(t).toISOString(), pid, kind, ...body }) + '\n';
    bytes += text.length;
    if (bytes > ACCEPTANCE_LOG_MAX_BYTES) {
      capped = true;
      try {
        append(file, JSON.stringify({ t, iso: new Date(t).toISOString(), pid, kind: 'log-capped' }) + '\n');
      } catch {
        /* ignore */
      }
      return;
    }
    try {
      append(file, text);
    } catch {
      /* logging must never affect the app */
    }
  };
  return {
    path: file,
    app: (event, extra) => write('app', { event, ...(extra ?? {}) }),
    lifecycle: (e) => write('helper', { ...e }),
    state: (s) =>
      write('state', {
        provider: s.provider,
        reason: s.reason,
        session: s.session,
        app: s.app,
        title: s.title,
        artist: s.artist,
        status: s.status,
        positionMs: s.positionMs,
        durationMs: s.durationMs,
      }),
  };
}
