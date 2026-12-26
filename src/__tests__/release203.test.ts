import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createEscapeGuard } from '../../electron/escapeGuard';
import { LIBRARY_BACKUP_KEY, LIBRARY_KEY, LIBRARY_PREV_KEY, LyricsLibrary, libraryBackupKey } from '../services/lyrics/lyricsLibrary';
import type { KeyValueStorage } from '../services/lyrics/lyricsLibrary';

const read = (f: string): string => readFileSync(path.resolve(__dirname, '../..', f), 'utf8');

describe('2.0.3 Escape-key force-quit watchdog', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('Escape with no panel open: renderer closes the app, watchdog stays armed as safety net and fires if nothing handles it', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    g.keyPressed();
    vi.advanceTimersByTime(2499);
    expect(quit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it.each(['settings', 'import', 'diagnostics', 'library'])('Escape with %s open: panel closes, watchdog is cancelled, app is NOT terminated', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    g.keyPressed();
    g.handled();
    expect(g.pending().escape).toBe(false);
    vi.advanceTimersByTime(60_000);
    expect(quit).not.toHaveBeenCalled();
  });

  it('repeated Escape presses never create competing timers and fire at most once', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    for (let i = 0; i < 10; i++) g.keyPressed();
    expect(vi.getTimerCount()).toBe(1);
    vi.advanceTimersByTime(5000);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('closing a panel and continuing to use the app: later Escapes behave independently', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    g.keyPressed(); g.handled(); // close settings
    vi.advanceTimersByTime(10_000);
    g.keyPressed(); g.handled(); // close import
    vi.advanceTimersByTime(10_000);
    expect(quit).not.toHaveBeenCalled();
    g.keyPressed(); // genuine quit
    vi.advanceTimersByTime(2500);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('a genuine close request still force-quits and is not cancelled by a handled-Escape message', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    g.closeRequested();
    g.handled();
    vi.advanceTimersByTime(2500);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('a hung renderer is force-quit, a recovered one is not', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    g.unresponsive(); g.responsive();
    vi.advanceTimersByTime(5000);
    expect(quit).not.toHaveBeenCalled();
    g.unresponsive();
    vi.advanceTimersByTime(2500);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('dispose clears all timers; the guard is inert afterwards; a new window gets a fresh guard (reopen)', () => {
    const quit = vi.fn();
    const g = createEscapeGuard(quit, 2500);
    g.keyPressed(); g.closeRequested(); g.unresponsive();
    g.dispose();
    expect(vi.getTimerCount()).toBe(0);
    g.keyPressed();
    expect(vi.getTimerCount()).toBe(0);
    const g2 = createEscapeGuard(quit, 2500);
    g2.keyPressed();
    vi.advanceTimersByTime(2500);
    expect(quit).toHaveBeenCalledTimes(1);
  });

  it('wiring: main uses the guard, never the old uncancelled timer; renderer acknowledges every panel-closing Escape', () => {
    const main = read('electron/main.ts');
    expect(main).not.toMatch(/armForceQuit|forceQuitTimer/);
    expect(main).toMatch(/guard\.dispose\(\)/);
    expect(main).toMatch(/CHANNEL_ESCAPE_HANDLED/);
    const app = read('src/App.tsx');
    // 2.0.5: 4 panel-closing paths + 1 for an Escape consumed by a nested step (escape layer). Every path that swallows Escape must ack it.
    expect(app.match(/notifyEscapeHandled\(\)/g)).toHaveLength(6);
  });
});

class Mem implements KeyValueStorage {
  data = new Map<string, string>();
  getItem(k: string): string | null { return this.data.get(k) ?? null; }
  setItem(k: string, v: string): void { this.data.set(k, v); }
  removeItem(k: string): void { this.data.delete(k); }
}

describe('2.0.3 library backup rotation', () => {
  it('multiple consecutive corruption events keep every distinct copy (up to 3), newest first', () => {
    const s = new Mem();
    const raws = ['{bad one', '{bad two', '{bad three'];
    for (const r of raws) {
      s.data.set(LIBRARY_KEY, r);
      const lib = new LyricsLibrary(s);
      expect(lib.recoveredFromCorruption).toBe(true);
      s.data.set(LIBRARY_KEY, r); // simulate the corrupt data reappearing
    }
    expect(s.data.get(LIBRARY_BACKUP_KEY)).toBe('{bad three');
    expect(s.data.get(libraryBackupKey(1))).toBe('{bad two');
    expect(s.data.get(libraryBackupKey(2))).toBe('{bad one');
  });

  it('the same corrupt bytes seen twice do not push older distinct backups out', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, '{a'); new LyricsLibrary(s);
    s.data.set(LIBRARY_KEY, '{b'); new LyricsLibrary(s);
    s.data.set(LIBRARY_KEY, '{b'); new LyricsLibrary(s);
    expect(new LyricsLibrary(s).listBackups()).toEqual(['{b', '{a']);
  });

  it('2.2.0: the fourth event keeps all four copies (history is now five deep); only a sixth drops the oldest', () => {
    const s = new Mem();
    for (const r of ['{1', '{2', '{3', '{4']) { s.data.set(LIBRARY_KEY, r); new LyricsLibrary(s); }
    expect(new LyricsLibrary(s).listBackups()).toEqual(['{4', '{3', '{2', '{1']);
    for (const r of ['{5', '{6']) { s.data.set(LIBRARY_KEY, r); new LyricsLibrary(s); }
    expect(new LyricsLibrary(s).listBackups()).toEqual(['{6', '{5', '{4', '{3', '{2']);
  });

  it('if the older backup cannot be moved, nothing is overwritten and saving is refused', () => {
    const s = new Mem();
    s.data.set(LIBRARY_BACKUP_KEY, '{old');
    s.data.set(LIBRARY_KEY, '{new');
    const set = s.setItem.bind(s);
    s.setItem = (k, v): void => { if (k.startsWith(LIBRARY_BACKUP_KEY)) throw new Error('QuotaExceededError'); set(k, v); };
    const lib = new LyricsLibrary(s);
    expect(lib.writeProtected).toBe(true);
    expect(s.data.get(LIBRARY_BACKUP_KEY)).toBe('{old');
    expect(s.data.get(LIBRARY_KEY)).toBe('{new');
  });

  it('valid libraries are untouched by rotation and still load', () => {
    const s = new Mem();
    s.data.set(LIBRARY_KEY, '{x'); new LyricsLibrary(s);
    s.data.set(LIBRARY_KEY, '[]');
    const lib = new LyricsLibrary(s);
    expect(lib.recoveredFromCorruption).toBe(false);
    expect(lib.listBackups()).toEqual(['{x']);
    expect(s.data.has(LIBRARY_PREV_KEY)).toBe(false);
  });
});
