// Real-Electron keyboard/focus check for modal panels (2.0.4). Run after `npm run build`, under Xvfb (+openbox). Not a Windows test.
const path = require('node:path');
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const app = await _electron.launch({ executablePath: require('electron'), args: [root, '--no-sandbox', '--disable-gpu'], cwd: root });
  const page = await app.firstWindow(); await page.waitForLoadState('load'); await sleep(2500);
  const inDialog = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  const activeName = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim() || document.activeElement?.tagName);
  const opener = page.getByRole('button', { name: 'Settings', exact: true });
  await opener.focus(); await opener.press('Enter'); await sleep(400);
  check('Enter on the Settings button opens the dialog', (await page.locator('[role="dialog"][aria-label="Settings"]').count()) === 1);
  check('focus moved into the dialog', await inDialog(), await activeName());
  let escaped = false;
  for (let i = 0; i < 30; i++) { await page.keyboard.press('Tab'); if (!(await inDialog())) escaped = true; }
  check('Tab x30 never leaves the dialog', !escaped);
  escaped = false;
  for (let i = 0; i < 30; i++) { await page.keyboard.press('Shift+Tab'); if (!(await inDialog())) escaped = true; }
  check('Shift+Tab x30 never leaves the dialog', !escaped);
  const names = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].filter((b) => !(b.getAttribute('aria-label') || b.textContent || '').trim()).length);
  check('every dialog button has an accessible name', names === 0, `unnamed=${names}`);
  await page.getByRole('button', { name: 'Manage library…' }).click(); await sleep(300);
  check('Library opens from Settings and takes focus', (await page.locator('[role="dialog"][aria-label="Lyrics library"]').count()) === 1 && (await inDialog()));
  await page.keyboard.press('Escape'); await sleep(300);
  check('Escape on Library returns to Settings with focus inside it', (await page.locator('[role="dialog"][aria-label="Settings"]').count()) === 1 && (await inDialog()));
  await page.keyboard.press('Escape'); await sleep(300);
  check('Escape closes Settings', (await page.locator('[role="dialog"]').count()) === 0);
  check('focus restored to the opening button', (await page.evaluate(() => document.activeElement?.textContent?.trim())) === 'Settings', await activeName());
  const visible = await page.evaluate(() => { const el = document.activeElement; if (!el) return false; const cs = getComputedStyle(el); return cs.outlineStyle !== 'none' || cs.textDecorationColor !== '' ; });
  check('focused control has a visible focus style (outline or underline colour)', visible);
  await app.close().catch(() => {});
  console.log(`${results.filter(Boolean).length}/${results.length} checks passed`);
  process.exit(results.every(Boolean) ? 0 : 1);
})().catch((e) => { console.error('smoke-a11y crashed:', e); process.exit(2); });
