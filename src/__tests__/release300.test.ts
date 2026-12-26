import { describe, expect, it } from 'vitest';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import type { ChildProcess } from 'node:child_process';
import { parseLrc } from '../services/lyrics/lrcParser';
import { parsePlainText } from '../services/lyrics/plainText';
import { normalizeCandidate } from '../services/lyrics/lyricsLibrary';
import { DEFAULT_EXHAUSTED_RETRY_MS, WindowsMediaProvider } from '../../electron/media/windowsMediaProvider';

describe('NOC-300-02: [mm:ss:xx] is hundredths, not hours', () => {
  it('reads [01:23:45] as 83.45 s and [00:12:50] as 12.5 s', () => {
    expect(parseLrc('[01:23:45]hello').lines[0].timeS).toBeCloseTo(83.45, 5);
    expect(parseLrc('[00:12:50]hello').lines[0].timeS).toBeCloseTo(12.5, 5);
  });
  it('keeps every other form unchanged', () => {
    expect(parseLrc('[01:23.45]a').lines[0].timeS).toBeCloseTo(83.45, 5);
    expect(parseLrc('[01:23]a').lines[0].timeS).toBe(83);
    expect(parseLrc('[1:02:03.5]a').lines[0].timeS).toBeCloseTo(3723.5, 5);
  });
  it('applies the same rule to enhanced word tags', () => {
    const l = parseLrc('[00:10.00]<00:10:00>Hi <00:10:50>there').lines[0];
    expect(l.words?.map((w) => w.timeS)).toEqual([10, 10.5]);
  });
  it('rejects invalid seconds in either form', () => {
    expect(parseLrc('[01:75:10]x').ok).toBe(false);
    expect(parseLrc('[1:75:10.5]x').ok).toBe(false);
  });
});

describe('NOC-300-03: display-spoofing characters never reach the constellation', () => {
  it('strips bidi overrides and zero-width characters from LRC and TXT lines and library metadata', () => {
    expect(parseLrc('[00:01.00]a\u202eb\u200bc').lines[0].text).toBe('abc');
    expect(parsePlainText('a\u2066b\u200fc').lines[0]).toBe('abc');
    const e = normalizeCandidate({ id: 'x', kind: 'txt', text: 'hi', meta: { title: 'T\u202eitle' }, trackKeys: [], addedAt: 1 });
    expect(e?.meta.title).toBe('T itle');
  });
});

interface FakeChild extends EventEmitter {
  out: PassThrough;
  stdout: PassThrough;
  stderr: PassThrough;
  killed: boolean;
  kill: () => boolean;
}
function fakeChild(): FakeChild {
  const c = new EventEmitter() as FakeChild;
  c.out = new PassThrough();
  c.stdout = c.out;
  c.stderr = new PassThrough();
  c.killed = false;
  c.kill = () => ((c.killed = true), true);
  return c;
}

describe('NOC-300-01: the media helper keeps retrying slowly after the backoff list is exhausted', () => {
  it('relaunches at the slow cadence, never faster, and stops cleanly', () => {
    const children: FakeChild[] = [];
    const delays: number[] = [];
    const q: (() => void)[] = [];
    const p = new WindowsMediaProvider({
      platform: 'win32',
      parentPid: 1,
      backoffMs: [10],
      exhaustedRetryMs: DEFAULT_EXHAUSTED_RETRY_MS,
      spawn: () => {
        const c = fakeChild();
        children.push(c);
        return c as unknown as ChildProcess;
      },
      setTimer: (fn, ms) => {
        if (ms !== 10000) { delays.push(ms); q.push(fn); } // 10000 = the watchdog
        return 0;
      },
      clearTimer: () => undefined,
    });
    p.start();
    for (let i = 0; i < 4; i++) {
      children[children.length - 1].emit('exit', 1);
      q.splice(0).forEach((f) => f());
    }
    expect(children.length).toBe(5);
    expect(delays).toEqual([10, 60000, 60000, 60000]);
    expect(p.getState()).toMatchObject({ provider: 'unavailable' });
    // recovers: a real snapshot after a relaunch is published again
    children[4].out.write('{"v":1,"type":"snapshot","sessions":[{"app":"Spotify.exe","title":"T","artist":"A","status":"playing","positionMs":1000,"durationMs":9000}]}\n');
    expect(p.getState()).toMatchObject({ provider: 'available', session: true, title: 'T' });
    p.stop();
    expect(q.length).toBe(0);
  });
});

import fs from 'node:fs';
import path from 'node:path';
describe('3.0.0 release metadata', () => {
  const read = (f: string): string => fs.readFileSync(path.resolve(__dirname, '..', '..', f), 'utf8');
  it('package.json and the lockfile agree on one semantic version (the exact pin moved to release310.test.ts in 3.1.0)', () => {
    const pkg = JSON.parse(read('package.json')) as { version: string };
    const lock = JSON.parse(read('package-lock.json')) as { version: string; packages: Record<string, { version?: string }> };
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages['']?.version).toBe(pkg.version);
  });
  it('README and INSTALL name the current version and do not claim a Windows production release', () => {
    const v = (JSON.parse(read('package.json')) as { version: string }).version;
    for (const f of ['README.md', 'INSTALL.md']) {
      expect(read(f)).toContain(v);
      expect(read(f)).not.toMatch(/Windows Production Ready/i);
    }
  });
});
