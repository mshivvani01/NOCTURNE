// Real-Electron Escape verification (2.0.4). Run after `npm run build`:
//   xvfb-run -a -s "-screen 0 1920x1080x24" bash -c 'openbox & sleep 1; NODE_PATH=<dir with playwright> node scripts/smoke-escape.cjs'
// Drives the BUILT app with real key events. Linux/Xvfb only; this is NOT a Windows test.
// The hung-renderer cases emit the webContents 'unresponsive'/'responsive' events synthetically (the renderer is not truly hung).
const path = require('node:path');
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const launch = () => _electron.launch({ executablePath: require('electron'), args: [root, '--no-sandbox', '--disable-gpu'], cwd: root });
const alive = (app) => { try { const p = app.process(); return p.exitCode === null && p.signalCode === null; } catch { return false; } };
const exitOf = (app, ms = 9000) => { const p = app.process(); if (!alive(app)) return Promise.resolve(p.exitCode); return Promise.race([new Promise((r) => p.once('exit', r)), sleep(ms).then(() => 'TIMEOUT')]); };
// Real OS-level key events via xdotool: Playwright's keyboard uses CDP and does NOT reach Electron's main-process
// 'before-input-event', so it cannot exercise the force-quit watchdog. Requires xdotool + a window manager.
const { execFileSync } = require('node:child_process');
const realEscape = () => execFileSync('xdotool', ['key', '--clearmodifiers', 'Escape']);
const dialog = (page) => page.locator('[role="dialog"]');

(async () => {
  // ---- run 1: every panel closes with Escape and the app survives well past the 2.5 s watchdog ----
  let app = await launch();
  let page = await app.firstWindow();
  await page.waitForLoadState('load'); await sleep(2500);
  await page.bringToFront(); await page.locator('body').click({ position: { x: 300, y: 300 } });

  const openSettings = async () => { await page.getByRole('button', { name: 'Settings', exact: true }).click(); await sleep(300); };
  for (const [name, button, label] of [['Settings', null, 'Settings'], ['Library', 'Manage library…', 'Lyrics library'], ['Import', 'Import lyrics…', 'Import lyrics'], ['Diagnostics', 'Open diagnostics…', 'Diagnostics']]) {
    await openSettings();
    if (button) { await page.getByRole('button', { name: button }).first().click(); await sleep(300); }
    check(`${name}: panel is open`, (await page.locator(`[role="dialog"][aria-label="${label}"]`).count()) === 1);
    realEscape(); await sleep(400);
    check(`${name}: Escape closed the panel`, (await page.locator(`[role="dialog"][aria-label="${label}"]`).count()) === 0);
    if (button) { // Settings sits underneath: close it too so state is clean
      if ((await dialog(page).count()) > 0) { realEscape(); await sleep(400); }
    }
    await sleep(3200); // longer than the 2.5 s watchdog
    check(`${name}: NOCTURNE still running 3.6 s after Escape`, alive(app) && (await dialog(page).count()) === 0);
  }

  // continue using the app, then repeated Escape on an open panel must not stack/kill
  await openSettings();
  realEscape(); await sleep(300);
  check('panel closed by Escape; app alive', alive(app) && (await dialog(page).count()) === 0);
  await openSettings();
  check('panels still usable after earlier Escapes', (await dialog(page).count()) === 1);
  realEscape(); await sleep(300);

  // hung renderer: recovered -> not force-quit
  await app.evaluate(({ BrowserWindow }) => { const wc = BrowserWindow.getAllWindows()[0].webContents; wc.emit('unresponsive'); setTimeout(() => wc.emit('responsive'), 500); });
  await sleep(4000);
  check('recovered renderer (synthetic unresponsive->responsive) is not force-quit', alive(app));

  // genuine quit: Escape with no panel
  for (let i = 0; i < 5; i++) { try { realEscape(); } catch { /* window already gone */ } await sleep(50); } // repeated Escape: one orderly shutdown
  const code = await exitOf(app);
  check('Escape (x5, no panel) closes NOCTURNE once, exit code 0', code === 0, String(code));

  // ---- run 2: reopen -> clean lifecycle; close button works ----
  app = await launch(); page = await app.firstWindow(); await page.waitForLoadState('load'); await sleep(2500);
  check('reopened application starts', alive(app));
  await openSettings(); realEscape(); await sleep(3500);
  check('reopened: panel Escape does not quit (fresh watchdog)', alive(app));
  await page.getByRole('button', { name: 'Close NOCTURNE' }).click();
  check('reopened: close button exits with code 0', (await exitOf(app)) === 0);

  // ---- run 3: truly unresponsive (synthetic event, never recovers) is force-quit ----
  app = await launch(); page = await app.firstWindow(); await page.waitForLoadState('load'); await sleep(2500);
  await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.emit('unresponsive'));
  const c3 = await exitOf(app, 8000);
  check('hung renderer (synthetic, no recovery) is force-quit within ~2.5 s', c3 === 0 || c3 === null, String(c3));

  console.log(`${results.filter(Boolean).length}/${results.length} checks passed`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('smoke-escape crashed:', e); process.exit(2); });
