import { EventEmitter } from 'node:events';
import { describe, expect, it, vi } from 'vitest';
import { createWindowControls, type WindowLike } from '../../electron/windowControls';
import { isWindowState } from '../../electron/security';

/** Minimal fake BrowserWindow that behaves like the real one for maximize/unmaximize/minimize. */
class FakeWindow extends EventEmitter implements WindowLike {
  destroyed = false;
  maximized = false;
  minimized = false;
  calls: string[] = [];
  isDestroyed = () => this.destroyed;
  isMaximized = () => this.maximized;
  isMinimized = () => this.minimized;
  maximize() {
    this.calls.push('maximize');
    this.maximized = true;
    this.emit('maximize');
  }
  unmaximize() {
    this.calls.push('unmaximize');
    this.maximized = false;
    this.emit('unmaximize');
  }
  minimize() {
    this.calls.push('minimize');
    this.minimized = true;
  }
}

describe('window controls', () => {
  it('minimize minimizes the window (once, not when already minimized)', () => {
    const w = new FakeWindow();
    const c = createWindowControls(w);
    c.minimize();
    c.minimize();
    expect(w.calls).toEqual(['minimize']);
  });
  it('toggleMaximize maximizes a normal window', () => {
    const w = new FakeWindow();
    createWindowControls(w).toggleMaximize();
    expect(w.calls).toEqual(['maximize']);
    expect(w.maximized).toBe(true);
  });
  it('toggleMaximize restores a maximized window', () => {
    const w = new FakeWindow();
    w.maximized = true;
    createWindowControls(w).toggleMaximize();
    expect(w.calls).toEqual(['unmaximize']);
    expect(w.maximized).toBe(false);
  });
  it('toggling twice returns to the original state', () => {
    const w = new FakeWindow();
    const c = createWindowControls(w);
    c.toggleMaximize();
    c.toggleMaximize();
    expect(c.getState()).toEqual({ maximized: false });
  });
  it('state is pushed on maximize and on restore (also when the OS, not the button, changes it)', () => {
    const w = new FakeWindow();
    const c = createWindowControls(w);
    const seen: boolean[] = [];
    const off = c.watchState((s) => seen.push(s.maximized));
    c.toggleMaximize(); // button
    w.unmaximize(); // e.g. snapped / double-clicked title bar
    w.maximize();
    expect(seen).toEqual([true, false, true]);
    off();
    w.unmaximize();
    expect(seen).toHaveLength(3); // unsubscribed
    expect(w.listenerCount('maximize') + w.listenerCount('unmaximize')).toBe(0);
  });
  it('pushed payloads always satisfy the strict state shape', () => {
    const w = new FakeWindow();
    const send = vi.fn();
    createWindowControls(w).watchState(send);
    w.maximize();
    for (const [state] of send.mock.calls) expect(isWindowState(state)).toBe(true);
  });
  it('never touches a destroyed window', () => {
    const w = new FakeWindow();
    const c = createWindowControls(w);
    const send = vi.fn();
    c.watchState(send);
    w.destroyed = true;
    c.minimize();
    c.toggleMaximize();
    w.emit('maximize');
    expect(w.calls).toEqual([]);
    expect(send).not.toHaveBeenCalled();
    expect(c.getState()).toEqual({ maximized: false });
  });
});

describe('window state validation', () => {
  it('accepts only { maximized: boolean }', () => {
    expect(isWindowState({ maximized: true })).toBe(true);
    expect(isWindowState({ maximized: false })).toBe(true);
    for (const bad of [null, undefined, 1, 'x', [], {}, { maximized: 'true' }, { maximized: 1 }]) expect(isWindowState(bad)).toBe(false);
  });
});
