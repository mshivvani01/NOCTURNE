// Linux/CI end-to-end check of the BUILT app in real Electron (run `npm run build` first).
//   xvfb-run -a -s "-screen 0 1920x1080x24" bash -c 'openbox & sleep 1; NODE_PATH=<dir containing playwright> node scripts/smoke-electron.cjs'
// A window manager (openbox) is needed so minimize/maximize really happen under Xvfb. This is NOT a Windows test.
// Verifies: bridge keys, no Node in renderer, network blocked, drag regions, minimize / maximize / restore (IPC + UI state),
// resize -> canvas, playback idle/play/pause/resume/restart/completion, Space key, close button + Escape exit code 0.
// Runs with --no-sandbox ONLY because CI containers usually run as root; the shipped app is sandboxed.
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const smokeUserData = fs.mkdtempSync(path.join(os.tmpdir(), 'nocturne-smoke-'));
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
const { spawnSync } = require('node:child_process');
const results = []; // true = PASS, false = FAIL, 'BLOCKED' = could not be evaluated in this environment
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
// 3.1.1: maximize/minimize are window-MANAGER operations. Under Xvfb with no window manager Electron cannot honour
// them, so those four checks cannot be evaluated. They are reported as BLOCKED (never PASS, never silently skipped)
// and the run exits 3 instead of 0. The assertions themselves are unchanged. Run with a WM (openbox) for a full result.
function hasWindowManager() {
  if (process.platform !== 'linux') return true; // Windows / macOS always have one
  if (process.env.NOCTURNE_SMOKE_ASSUME_WM === '1') return true;
  const r = spawnSync('xprop', ['-root', '_NET_SUPPORTING_WM_CHECK'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) return false; // cannot prove a WM exists -> treat as absent
  return /window id # 0x[0-9a-f]+/i.test(r.stdout);
}
const WM = hasWindowManager();
console.log(`Window manager detected: ${WM}${WM ? '' : '  (the 4 window-manager checks will be reported BLOCKED, not PASS)'}`);
const wmCheck = async (name, evalOk, extra = '') => {
  if (!WM) { results.push('BLOCKED'); console.log(`BLOCKED  ${name}  no window manager in this X server; cannot be evaluated here. Re-run with openbox or on Windows.`); return; }
  const ok = await evalOk(); check(name, ok, typeof extra === 'function' ? await extra() : extra);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const launch = () => _electron.launch({ executablePath: require('electron'), args: [root, `--user-data-dir=${smokeUserData}`, '--no-sandbox', '--disable-gpu'], cwd: root });
const win0 = (app, fn) => app.evaluate(({ BrowserWindow }, f) => eval(f)(BrowserWindow.getAllWindows()[0], BrowserWindow), fn.toString());
const exitOf = (app) => { const p = app.process(); return Promise.race([new Promise((r) => p.once('exit', r)), sleep(9000).then(() => 'TIMEOUT')]); };

(async () => {
  // ---------- run 1: everything, ends with the close button ----------
  const app = await launch();
  const page = await app.firstWindow();
  await page.waitForLoadState('load');
  await sleep(2500);
  const onboarding = page.locator('section[aria-label="Welcome to NOCTURNE"]');
  const hasOnboarding = (await onboarding.count()) === 1;
  check('first launch shows privacy onboarding modal', hasOnboarding);
  if (hasOnboarding) {
    await onboarding.locator('button:has-text("Use Offline Mode Only")').click();
    await sleep(400);
    check('onboarding modal closes after selection', (await onboarding.count()) === 0);
  }

  const r = await page.evaluate(async () => ({
    keys: Object.keys(window.nocturne || {}).sort().join(),
    node: [typeof require, typeof process, typeof module],
    fetch: await fetch('https://example.com').then(() => 'fetched', () => 'blocked'),
  }));
  check('bridge exposes exactly the whitelisted API', r.keys === 'cancelLyrics,getAppInfo,getLyricsProviders,getMediaState,getWindowState,importLyricsFile,loadLyrics,minimizeWindow,notifyEscapeHandled,onMediaState,onWindowState,openLibraryBackup,requestClose,saveDiagnosticsReport,saveLibraryBackup,searchLyrics,toggleMaximizeWindow', r.keys);
  check('no Node globals in renderer', r.node.every((t) => t === 'undefined'));
  check('network blocked', r.fetch === 'blocked');

  const info = await win0(app, (w, BW) => ({ n: BW.getAllWindows().length, fs: w.isFullScreen(), max: w.isMaximized() }));
  check('one window, not true full-screen', info.n === 1 && !info.fs);
  await wmCheck('launches maximized', () => info.max === true);

  // drag regions: only the empty title strip drags
  const regions = await page.evaluate(() => {
    const reg = (sel) => [...document.querySelectorAll(sel)].map((e) => getComputedStyle(e).webkitAppRegion);
    return { strip: reg('.titlebar-drag'), wc: reg('.wc-button'), pb: reg('.pb-button'), canvas: reg('.constellation-canvas'), stage: reg('.stage'), playbar: reg('.playbar') };
  });
  check('title strip is a drag region', regions.strip.length === 1 && regions.strip[0] === 'drag');
  check('all window + playback buttons are no-drag', regions.wc.length === 3 && regions.wc.every((v) => v === 'no-drag') && regions.pb.every((v) => v !== 'drag'), JSON.stringify(regions));
  check('canvas / stage / playbar are NOT draggable', [regions.canvas, regions.stage, regions.playbar].every((a) => a.every((v) => v !== 'drag')));

  // maximize / restore through the UI
  const maxBtn = page.locator('.wc-button[data-state]');
  await wmCheck('max button says Restore while maximized', async () => (await maxBtn.getAttribute('aria-label')) === 'Restore', () => maxBtn.getAttribute('aria-label'));
  await maxBtn.click(); await sleep(1200);
  const restored = await win0(app, (w) => ({ max: w.isMaximized(), b: w.getBounds() }));
  check('Restore click -> window is no longer maximized', restored.max === false, JSON.stringify(restored.b));
  check('icon/label changes to Maximize', (await maxBtn.getAttribute('aria-label')) === 'Maximize' && (await maxBtn.getAttribute('data-state')) === 'normal');
  await sleep(500);
  const cv = await page.evaluate(() => { const c = document.querySelector('canvas'); const b = c.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), bw: c.width, bh: c.height, iw: innerWidth, ih: innerHeight, dpr: devicePixelRatio, top: b.top }; });
  check('canvas fills width and sits between title bar (44) and playback bar (96)', cv.w === cv.iw && cv.h === cv.ih - 44 - 96 && cv.top === 44, JSON.stringify(cv));
  check('canvas backing store matches CSS size x DPR', Math.abs(cv.bw - cv.w * cv.dpr) <= 1 && Math.abs(cv.bh - cv.h * cv.dpr) <= 1);
  await maxBtn.click(); await sleep(1200);
  await wmCheck('Maximize click -> maximized again', async () => (await win0(app, (w) => w.isMaximized())) === true && (await maxBtn.getAttribute('aria-label')) === 'Restore');
  // state changed from outside the button (OS / API) must sync to the UI
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].unmaximize()); await sleep(1000);
  check('external unmaximize syncs the button', (await maxBtn.getAttribute('data-state')) === 'normal');
  // resize -> canvas follows
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setSize(1000, 640)); await sleep(1000);
  const cv2 = await page.evaluate(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), ih: innerHeight, iw: innerWidth }; });
  check('after resize the canvas is recalculated', cv2.w === cv2.iw && cv2.h === cv2.ih - 140, JSON.stringify(cv2));
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].maximize()); await sleep(1000);

  // minimize
  await page.locator('button[aria-label="Minimize"]').click(); await sleep(1200);
  await wmCheck('Minimize click -> window minimized', async () => (await win0(app, (w) => w.isMinimized())) === true);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].restore()); await sleep(1000);

  // playback
  const caption = () => page.locator('.pb-caption span').nth(1).textContent();
  const elapsed = async () => { const [m, s] = (await page.locator('.pb-time span').first().innerText()).split(':').map(Number); return m * 60 + s; };
  const words = () => page.locator('ul.sr-only li').count();
  check('idle at launch: Ready, 0:00, no words, prompt shown, labelled Demo / no music', (await caption()) === 'Ready' && (await elapsed()) === 0 && (await words()) === 0 && (await page.locator('.stage-prompt').count()) === 1 && /no music connected/i.test(await page.locator('.pb-caption').textContent()));
  const total = await page.locator('.pb-total').innerText();
  check('total demo duration is shown', /^\d+:\d\d$/.test(total) && total !== '0:00', total);
  await page.locator('button[aria-label="Play"]').click(); await sleep(3500);
  check('Play -> Playing, time advances, words appear', (await caption()) === 'Playing' && (await elapsed()) >= 2 && (await words()) >= 3, `t=${await elapsed()} words=${await words()}`);
  await page.locator('button[aria-label="Pause"]').click(); await sleep(300);
  const t1 = await elapsed(); const w1 = await words(); const fill1 = await page.locator('.pb-progress-fill').evaluate((e) => e.style.transform);
  await sleep(2500);
  check('Pause freezes time, words and progress', (await caption()) === 'Paused' && (await elapsed()) === t1 && (await words()) === w1 && (await page.locator('.pb-progress-fill').evaluate((e) => e.style.transform)) === fill1, `t=${t1} words=${w1} ${fill1}`);
  await page.locator('button[aria-label="Resume"]').click(); await sleep(2500);
  check('Resume continues from the paused position', (await caption()) === 'Playing' && (await elapsed()) >= t1 + 1 && (await words()) >= w1, `t=${await elapsed()}`);
  await page.keyboard.press('Space'); await sleep(300);
  check('Space pauses', (await caption()) === 'Paused');
  await page.keyboard.press('Space'); await sleep(300);
  check('Space resumes', (await caption()) === 'Playing');
  await page.locator('button[aria-label="Restart"]').click(); await sleep(1200);
  check('Restart -> back near 0:00 and playing', (await caption()) === 'Playing' && (await elapsed()) <= 1, `t=${await elapsed()}`);
  const progressAt = await page.locator('.pb-progress').getAttribute('aria-valuetext');
  check('progress bar exposes accessible text', /^\d+:\d\d of \d+:\d\d$/.test(progressAt), progressAt);
  // completion (real time)
  const [tm, ts] = total.split(':').map(Number); const dur = tm * 60 + ts;
  console.log(`waiting ~${dur + 2}s for the demo to finish...`);
  await sleep((dur + 2) * 1000);
  check('completion: Completed, bar full, elapsed == total, stays (no auto-loop), Replay offered', (await caption()) === 'Completed' && (await page.locator('.pb-time span').first().innerText()) === total && (await page.locator('.pb-progress-fill').evaluate((e) => e.style.transform)) === 'scaleX(1)' && (await page.locator('button[aria-label="Replay"]').count()) === 1);
  await sleep(4000);
  check('still completed 4 s later (no loop)', (await caption()) === 'Completed' && (await words()) > 20);
  await page.locator('button[aria-label="Replay"]').click(); await sleep(1500);
  check('Replay restarts the demo', (await caption()) === 'Playing' && (await words()) <= 4);

  // settings & diagnostics panel check
  const settingsBtn = page.locator('button[aria-label="Settings"]');
  if ((await settingsBtn.count()) === 1) {
    await settingsBtn.click();
    await sleep(400);
    const settingsDlg = page.locator('section[aria-label="Settings"]');
    const diagBtn = settingsDlg.locator('button:has-text("Diagnostics")');
    check('Settings opens and exposes Diagnostics button', (await settingsDlg.count()) === 1 && (await diagBtn.count()) === 1);
    if ((await diagBtn.count()) === 1) {
      await diagBtn.click();
      await sleep(400);
      const diagDlg = page.locator('section[aria-label="Diagnostics"]');
      check('Diagnostics panel opens and shows live fields', (await diagDlg.count()) === 1);
      await diagDlg.locator('button:has-text("Close")').click();
      await sleep(300);
    }
  }

  // close button -> clean exit
  const ex1 = exitOf(app);
  await page.locator('button[aria-label="Close NOCTURNE"]').click();
  const code1 = await ex1;
  check('Close button exits with code 0', code1 === 0, String(code1));
  if (code1 === 'TIMEOUT') await app.close();

  // ---------- run 2: Escape ----------
  const app2 = await launch();
  const p2 = await app2.firstWindow(); await p2.waitForLoadState('load'); await sleep(2500);
  const ob2 = p2.locator('section[aria-label="Welcome to NOCTURNE"]');
  if ((await ob2.count()) === 1) {
    await ob2.locator('button:has-text("Use Offline Mode Only")').click();
    await sleep(300);
  }
  const ex2 = exitOf(app2);
  await p2.keyboard.press('Escape');
  const code2 = await ex2;
  check('Escape exits with code 0', code2 === 0, String(code2));
  if (code2 === 'TIMEOUT') await app2.close();

  const failed = results.filter((x) => x === false).length;
  const blocked = results.filter((x) => x === 'BLOCKED').length;
  const passed = results.filter((x) => x === true).length;
  console.log(`${passed}/${results.length} checks passed, ${failed} failed, ${blocked} BLOCKED`);
  process.exit(failed ? 1 : blocked ? 3 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
