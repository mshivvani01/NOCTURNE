import { spawn as nodeSpawn } from 'node:child_process';
import type { ChildProcess, SpawnOptions } from 'node:child_process';
import path from 'node:path';
import { parseHelperLine, sameMediaState } from './mediaProtocol';
import type { MediaWireState, UnavailableReason } from './mediaProtocol';
import { buildSmtcScript, encodePowerShell } from './smtcScript';

export type SpawnFn = (command: string, args: string[], options: SpawnOptions) => ChildProcess;
type Listener = (state: MediaWireState) => void;

/**
 * 3.1.0: structured helper lifecycle events, for the Windows acceptance harness and diagnostics. They describe ONLY this
 * provider's own PowerShell helper (pid, exit code, timer delays). They never carry track metadata.
 */
export type HelperLifecycleEvent =
  | { event: 'spawn'; pid?: number; attempt: number }
  | { event: 'spawn-failed' }
  | { event: 'first-output'; pid?: number; sinceSpawnMs: number }
  | { event: 'exit'; pid?: number; code: number | null; signal: string | null; uptimeMs: number }
  | { event: 'error'; pid?: number }
  | { event: 'watchdog'; pid?: number; reason: 'silent' | 'no-valid-output' }
  | { event: 'retry-scheduled'; delayMs: number; failures: number; slowCadence: boolean }
  | { event: 'retry-suppressed'; reason: 'already-scheduled' }
  | { event: 'healthy-reset' }
  | { event: 'stop'; pid?: number };

export interface WindowsMediaProviderOptions {
  platform?: NodeJS.Platform;
  spawn?: SpawnFn;
  parentPid?: number;
  systemRoot?: string;
  /** Delays between helper restarts after a crash. After the list is exhausted the provider reports `unavailable`. */
  backoffMs?: readonly number[];
  /**
   * 3.0.0: after the backoff list is exhausted the provider stays `unavailable` but keeps trying at this slow, fixed
   * interval (main.ts passes DEFAULT_EXHAUSTED_RETRY_MS = 60 s), so a transient failure (PowerShell blocked for a moment, WinRT not ready after login or
   * resume from sleep) recovers without restarting NOCTURNE. Omitted/`null` keeps the pre-3.0.0 give-up-for-good behaviour (the class default, so the 1.9.1 tests keep asserting it).
   */
  exhaustedRetryMs?: number | null;
  setTimer?: (fn: () => void, ms: number) => { unref?: () => void } | number;
  clearTimer?: (handle: unknown) => void;
  /** 3.1.0: optional lifecycle observer. Must not throw; a throwing observer is swallowed and never affects the helper. */
  onLifecycle?: (e: HelperLifecycleEvent) => void;
}

const DEFAULT_BACKOFF = [1000, 2000, 5000, 10000, 30000];
export const DEFAULT_EXHAUSTED_RETRY_MS = 60000;
/** A helper that stays up this long is considered healthy again (restart counter resets). */
const HEALTHY_MS = 15000;
/** The helper emits one line per second. No line at all for this long means it is hung (WinRT stall): it is replaced. */
export const WATCHDOG_MS = 10000;

/**
 * Read-only Windows media metadata provider. Runs one small PowerShell helper process (no native Node addon,
 * no unmaintained dependency) and forwards sanitised states. Failure of the helper never throws into the app:
 * it is reported as an `unavailable` state and the helper is restarted with backoff.
 */
export class WindowsMediaProvider {
  private listeners = new Set<Listener>();
  private child: ChildProcess | null = null;
  private last: MediaWireState | null = null;
  private stopped = true;
  private failures = 0;
  private startedAt = 0;
  private spawnCount = 0;
  private sawValidOutput = false;
  private buffer = '';
  private timer: unknown = null;
  private watchdog: unknown = null;
  private readonly platform: NodeJS.Platform;
  private readonly spawnFn: SpawnFn;
  private readonly backoff: readonly number[];

  constructor(private readonly opts: WindowsMediaProviderOptions = {}) {
    this.platform = opts.platform ?? process.platform;
    this.spawnFn = opts.spawn ?? ((c, a, o) => nodeSpawn(c, a, o));
    this.backoff = opts.backoffMs ?? DEFAULT_BACKOFF;
  }

  private emit(e: HelperLifecycleEvent): void {
    try {
      this.opts.onLifecycle?.(e);
    } catch {
      /* an observer can never break the helper */
    }
  }

  getState(): MediaWireState | null {
    return this.last;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    if (this.platform !== 'win32') {
      this.publish({ provider: 'unavailable', reason: 'unsupported-platform', session: false });
      return;
    }
    this.launch();
  }

  stop(): void {
    this.stopped = true;
    if (this.timer !== null) (this.opts.clearTimer ?? ((h) => clearTimeout(h as NodeJS.Timeout)))(this.timer);
    this.timer = null;
    this.clearWatchdog();
    const child = this.child;
    this.child = null;
    if (child) {
      this.emit({ event: 'stop', pid: child.pid });
      this.dispose(child);
    }
  }

  /**
   * Detaches every listener from a helper and kills it. Only ever touches the helper process this provider started
   * (never Spotify or any other app). A no-op error listener stays so a late kill/pipe error cannot become an
   * uncaught exception in the main process.
   */
  private dispose(child: ChildProcess): void {
    child.stdout?.removeAllListeners();
    child.stderr?.removeAllListeners();
    child.removeAllListeners();
    child.on('error', () => undefined);
    try {
      if (!child.killed) child.kill();
    } catch {
      /* already gone */
    }
  }

  private clearWatchdog(): void {
    if (this.watchdog !== null) (this.opts.clearTimer ?? ((h) => clearTimeout(h as NodeJS.Timeout)))(this.watchdog);
    this.watchdog = null;
  }

  /** (Re)arms the hung-helper timer; called on every line received. */
  private armWatchdog(child: ChildProcess): void {
    this.clearWatchdog();
    const set = this.opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    const handle = set(() => {
      this.watchdog = null;
      if (this.stopped || this.child !== child) return;
      this.emit({ event: 'watchdog', pid: child.pid, reason: this.sawValidOutput ? 'silent' : 'no-valid-output' });
      // Hung helper: tear it down and go through the normal (backed-off) restart path.
      this.child = null;
      this.dispose(child);
      this.publish({ provider: 'unavailable', reason: 'helper-failed', session: false }); // never leave stale metadata up
      this.fail('helper-failed');
    }, WATCHDOG_MS);
    if (typeof handle === 'object' && handle && 'unref' in handle) (handle as { unref?: () => void }).unref?.();
    this.watchdog = handle;
  }

  private publish(state: MediaWireState): void {
    if (sameMediaState(this.last, state)) return;
    this.last = state;
    for (const l of [...this.listeners]) {
      try {
        l(state);
      } catch (error) {
        console.error('[NOCTURNE] media listener error', error);
      }
    }
  }

  private fail(reason: UnavailableReason): void {
    this.child = null;
    this.clearWatchdog();
    if (this.stopped) return;
    if (this.timer !== null) {
      this.emit({ event: 'retry-suppressed', reason: 'already-scheduled' });
      return; // a restart is already scheduled: never queue a second helper
    }
    if (Date.now() - this.startedAt > HEALTHY_MS) {
      if (this.failures > 0) this.emit({ event: 'healthy-reset' });
      this.failures = 0;
    }
    let delay = this.backoff[this.failures];
    this.failures++;
    if (delay === undefined) {
      this.publish({ provider: 'unavailable', reason, session: false });
      const slow = this.opts.exhaustedRetryMs ?? null;
      if (slow === null) return;
      this.failures = this.backoff.length; // stay on the slow cadence; the counter resets only after a helper proves healthy
      delay = slow;
    }
    this.emit({ event: 'retry-scheduled', delayMs: delay, failures: this.failures, slowCadence: this.failures >= this.backoff.length });
    const set = this.opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    const handle = set(() => {
      this.timer = null;
      if (!this.stopped) this.launch();
    }, delay);
    if (typeof handle === 'object' && handle && 'unref' in handle) (handle as { unref?: () => void }).unref?.();
    this.timer = handle;
  }

  private launch(): void {
    if (this.child) return; // never run two helpers at once
    const root = this.opts.systemRoot ?? process.env.SystemRoot ?? 'C:\\Windows';
    const exe = path.win32.join(root, 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
    let child: ChildProcess;
    try {
      const script = buildSmtcScript(this.opts.parentPid ?? process.pid);
      child = this.spawnFn(
        exe,
        ['-NoLogo', '-NoProfile', '-NonInteractive', '-EncodedCommand', encodePowerShell(script)],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], shell: false },
      );
    } catch {
      this.emit({ event: 'spawn-failed' });
      this.publish({ provider: 'unavailable', reason: 'helper-start-failed', session: false });
      return;
    }
    this.child = child;
    this.startedAt = Date.now();
    this.buffer = '';
    this.sawValidOutput = false;
    this.spawnCount++;
    this.emit({ event: 'spawn', pid: child.pid, attempt: this.spawnCount });
    this.armWatchdog(child);
    child.stdout?.setEncoding('utf8');
    child.stdout?.on('data', (chunk: string) => {
      if (this.child !== child) return;
      this.buffer += chunk;
      if (this.buffer.length > 65536) this.buffer = ''; // runaway output without newlines
      let valid = false;
      let nl: number;
      while ((nl = this.buffer.indexOf('\n')) >= 0) {
        const line = this.buffer.slice(0, nl);
        this.buffer = this.buffer.slice(nl + 1);
        const state = parseHelperLine(line);
        if (state) {
          valid = true;
          this.publish(state);
        }
      }
      // 3.1.0: only a line that parses as a valid helper message proves the helper is alive and working. Before this,
      // ANY bytes re-armed the watchdog, so a helper printing garbage forever was never replaced and the last track
      // stayed on screen indefinitely.
      if (valid) {
        if (!this.sawValidOutput) {
          this.sawValidOutput = true;
          this.emit({ event: 'first-output', pid: child.pid, sinceSpawnMs: Date.now() - this.startedAt });
        }
        this.armWatchdog(child);
      }
    });
    child.stderr?.on('data', () => undefined); // never surfaced; drained so the pipe cannot block
    child.on('error', () => {
      if (this.child !== child) return;
      this.emit({ event: 'error', pid: child.pid });
      // 'error' can also mean a failed kill/pipe on a helper that is still alive: make sure it is gone before the
      // restart is scheduled, otherwise two helpers would poll at once.
      this.child = null;
      this.dispose(child);
      this.publish({ provider: 'unavailable', reason: 'helper-start-failed', session: false });
      this.fail('helper-start-failed');
    });
    child.on('exit', (code: number | null, signal: NodeJS.Signals | null) => {
      if (this.child !== child) return;
      this.emit({ event: 'exit', pid: child.pid, code: code ?? null, signal: signal ?? null, uptimeMs: Date.now() - this.startedAt });
      this.child = null;
      this.dispose(child);
      this.publish({ provider: 'unavailable', reason: 'helper-failed', session: false });
      this.fail('helper-failed');
    });
  }
}
