// Dev-mode renderer performance probe (Linux/Xvfb or any desktop). Needs: `vite` running on :5173, `tsc -p tsconfig.electron.json` done,
// playwright resolvable (NODE_PATH). Measures rAF callback time (JS cost of one animation frame incl. canvas calls) and renderer CPU.
//   node scripts/perf-harness.cjs [sequenceId=stress] [width=1920] [height=1080]
// NOTE: numbers come from software rendering (--disable-gpu) on whatever machine runs this; compare before/after on the SAME machine only.
const path = require('node:path');
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
const [seq = 'stress', W = '1920', H = '1080'] = process.argv.slice(2);
const stats = (a) => { if (!a.length) return {}; const s = [...a].sort((x, y) => x - y); const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return { n: a.length, mean: +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(2), p50: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), max: +s[s.length - 1].toFixed(2) }; };
(async () => {
  const app = await _electron.launch({ executablePath: require('electron'), args: [root, '--no-sandbox', '--disable-gpu'], cwd: root, env: { ...process.env, NOCTURNE_DEV_URL: 'http://127.0.0.1:5173', NOCTURNE_WINDOWED: '1' } });
  const win = await app.firstWindow();
  await app.evaluate(({ BrowserWindow }, [w, h]) => { const b = BrowserWindow.getAllWindows()[0]; b.setSize(+w, +h); b.center(); }, [W, H]);
  await win.waitForLoadState('load');
  await win.evaluate(() => {
    window.__frames = []; window.__drew = false;
    // A "draw" = the engine clearing the whole canvas (one per rendered frame). Skipped idle ticks are not counted.
    const fr = CanvasRenderingContext2D.prototype.fillRect;
    CanvasRenderingContext2D.prototype.fillRect = function (x, y, w, h) { if (x === 0 && y === 0 && w >= 500 && this.canvas.className === 'constellation-canvas') window.__drew = true; return fr.call(this, x, y, w, h); };
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => raf((t) => { window.__drew = false; const s = performance.now(); cb(t); const d = performance.now() - s; if (window.__drew) window.__frames.push([s, d]); });
  });
  await win.waitForSelector('select');
  await win.evaluate((id) => {
    const sel = document.querySelector('select'); const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    set.call(sel, id); sel.dispatchEvent(new Event('change', { bubbles: true }));
    const loop = document.querySelector('input[type=checkbox]'); if (loop && loop.checked) loop.click();
    const sp = document.querySelector('input[type=range]'); const ss = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; ss.call(sp, '3'); sp.dispatchEvent(new Event('input', { bubbles: true }));
  }, seq);
  const sample = async (ms) => {
    const cpuOf = () => app.evaluate(({ app }) => { const o = {}; for (const p of app.getAppMetrics()) o[p.type] = (o[p.type] || 0) + p.cpu.cumulativeCPUUsage; return o; });
    const m0 = await cpuOf();
    const t0 = await win.evaluate(() => performance.now());
    await new Promise((r) => setTimeout(r, ms));
    const m1 = await cpuOf();
    const t1 = await win.evaluate(() => performance.now());
    const frames = await win.evaluate(([a, b]) => window.__frames.filter(([s]) => s >= a && s <= b), [t0, t1]);
    const secs = (t1 - t0) / 1000;
    const cpu = {}; let total = 0;
    for (const k of Object.keys(m1)) { const v = ((m1[k] - (m0[k] || 0)) / secs) * 100; cpu[k] = +v.toFixed(1); total += v; }
    return { drawsPerSec: +(frames.length / secs).toFixed(1), drawCallMs: stats(frames.map((f) => f[1])), cpuPctOfOneCore: { ...cpu, total: +total.toFixed(1) } };
  };
  const out = { seq, viewport: `${W}x${H}` };
  out.revealing = await sample(9000);
  const total = await win.evaluate(() => document.querySelectorAll('ul li').length);
  out.revealedAfterReveal = total;
  await new Promise((r) => setTimeout(r, 22000));
  out.revealedBeforeSettle = await win.evaluate(() => document.querySelectorAll('ul li').length);
  out.settled = await sample(8000);
  if (process.env.SHOT) await win.screenshot({ path: process.env.SHOT });
  console.log(JSON.stringify(out));
  await app.close();
})().catch((e) => { console.error(e); process.exit(1); });
