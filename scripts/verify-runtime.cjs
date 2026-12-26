// Linux/CI runtime verification of the built app (run `npm run build` first):
//   NODE_PATH=<dir with playwright> xvfb-run -a node scripts/verify-runtime.cjs
// Measures real word-reveal times in the running renderer, Electron/Chromium versions, and close-button exit.
const path = require('node:path');
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
async function launch() {
  return _electron.launch({ executablePath: require('electron'), args: [root, '--no-sandbox', '--disable-gpu'], cwd: root });
}
(async () => {
  let app = await launch();
  let win = await app.firstWindow();
  await win.waitForSelector('ul', { state: 'attached' });
  const versions = await app.evaluate(({ app }) => ({ electron: process.versions.electron, chrome: process.versions.chrome, node: process.versions.node, appVersion: app.getVersion(), packaged: app.isPackaged, loginItem: app.getLoginItemSettings().openAtLogin }));
  // Observe word reveals (accessible <li> mirror) from now on.
  await win.evaluate(() => {
    window.__t0 = performance.now(); window.__rev = [];
    const ul = document.querySelector('ul');
    const seen = new Set();
    const obs = new MutationObserver(() => {
      ul && [...ul.children].forEach((li, i) => { if (!seen.has(i)) { seen.add(i); window.__rev.push([li.textContent, performance.now() - window.__t0]); } });
    });
    ul && obs.observe(ul, { childList: true });
    window.__hasUl = !!ul;
  });
  await new Promise((r) => setTimeout(r, 22000));
  const rev = await win.evaluate(() => ({ has: window.__hasUl, rev: window.__rev }));
  console.log(JSON.stringify({ versions, nReveals: rev.rev.length, hasUl: rev.has }));
  console.log(JSON.stringify(rev.rev.map(([w, t]) => [w, Math.round(t)])));
  const exited = new Promise((res) => app.process().once('exit', res));
  await win.click('button.close-button');
  const code = await Promise.race([exited, new Promise((r) => setTimeout(() => r('TIMEOUT'), 8000))]);
  console.log('close-button exit code:', code);
  if (code === 'TIMEOUT') await app.close();
})().catch((e) => { console.error(e); process.exit(1); });
