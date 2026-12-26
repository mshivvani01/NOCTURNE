// Real-Electron check of the library-recovery UI (2.3.0). Run `npm run build` first, under Xvfb (+openbox). NOT a Windows test.
// Seeds a library that is cut off mid-entry, restarts the renderer, then drives the REAL rendered Library > Recover lyrics flow.
const path = require('node:path');
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const entry = (id) => ({ id, kind: 'txt', text: `lyrics for ${id}`, meta: { title: `Song ${id}`, artist: 'Artist' }, trackKeys: [], addedAt: 1000 });
(async () => {
  const app = await _electron.launch({ executablePath: require('electron'), args: [root, '--no-sandbox', '--disable-gpu'], cwd: root });
  const page = await app.firstWindow(); await page.waitForLoadState('load'); await sleep(2000);
  const full = JSON.stringify([entry('a'), entry('b'), entry('c')]);
  const cut = full.slice(0, full.length - 20); // damaged inside the third entry
  await page.evaluate((c) => { localStorage.clear(); localStorage.setItem('nocturne.lyricsLibrary.v1', c); }, cut);
  await page.reload(); await page.waitForLoadState('load'); await sleep(2000);
  const inDialog = () => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'));
  const lib = page.locator('[role="dialog"][aria-label="Lyrics library"]');
  await page.getByRole('button', { name: 'Settings', exact: true }).click(); await sleep(300);
  await page.getByRole('button', { name: 'Manage library…' }).click(); await sleep(400);
  check('Library opens', (await lib.count()) === 1);
  check('unreadable-data notice is shown', (await lib.getByText(/could not be read/i).count()) >= 1);
  const recoverBtn = lib.getByRole('button', { name: 'Recover lyrics…' });
  check('Recover lyrics… is enabled', await recoverBtn.isEnabled());
  await recoverBtn.click(); await sleep(300);
  check('copy list opens', (await lib.getByRole('group', { name: 'Recover lyrics' }).count()) === 1);
  check('the set-aside copy reports 2 readable entries', (await lib.getByText(/2 readable entries/).count()) === 1);
  await lib.getByRole('button', { name: 'Preview' }).first().click(); await sleep(300);
  check('preview opens', (await lib.getByRole('group', { name: 'Recovery preview' }).count()) === 1);
  check('preview says the copy is damaged', (await lib.getByText(/copy is damaged/i).count()) === 1);
  const boxes = lib.getByRole('checkbox');
  check('one named checkbox per addable entry (2), all ticked', (await boxes.count()) === 2 && (await boxes.nth(0).isChecked()) && (await boxes.nth(1).isChecked()), `n=${await boxes.count()}`);
  check('checkboxes have accessible names', (await boxes.nth(0).getAttribute('aria-label')) === 'Restore Song a by Artist', await boxes.nth(0).getAttribute('aria-label'));
  check('focus moved into the preview step (not lost to <body>)', await page.evaluate(() => !!document.activeElement?.closest('[aria-label="Recovery preview"]')));
  let escaped = false;
  for (let i = 0; i < 25; i++) { await page.keyboard.press('Tab'); if (!(await inDialog())) escaped = true; }
  check('Tab x25 stays inside the dialog during preview', !escaped);
  escaped = false;
  for (let i = 0; i < 25; i++) { await page.keyboard.press('Shift+Tab'); if (!(await inDialog())) escaped = true; }
  check('Shift+Tab x25 stays inside the dialog during preview', !escaped);
  // Escape steps back one level, applies nothing
  await page.keyboard.press('Escape'); await sleep(300);
  check('Escape from preview returns to the copy list', (await lib.getByRole('group', { name: 'Recover lyrics' }).count()) === 1 && (await lib.count()) === 1);
  await page.keyboard.press('Escape'); await sleep(300);
  check('Escape from the list returns to the library (still open)', (await lib.count()) === 1 && (await lib.getByRole('group', { name: 'Recover lyrics' }).count()) === 0);
  check('focus returns to Recover lyrics… on the library', (await page.evaluate(() => document.activeElement?.textContent?.trim())) === 'Recover lyrics…');
  check('cancel path added nothing (library still empty)', (await lib.getByText('Song a').count()) === 0);
  // selection
  await lib.getByRole('button', { name: 'Recover lyrics…' }).click(); await sleep(200);
  await lib.getByRole('button', { name: 'Preview' }).first().click(); await sleep(300);
  await lib.getByRole('button', { name: 'Select none' }).click(); await sleep(150);
  check('Select none -> 0 of 2 and confirm disabled', (await lib.getByText('0 of 2 selected').count()) === 1 && (await lib.getByRole('button', { name: 'Select entries to add' }).isDisabled()));
  await lib.getByRole('button', { name: 'Select all' }).click(); await sleep(150);
  await boxes.nth(1).uncheck(); await sleep(150);
  check('untick one -> 1 of 2 selected, button says Add 1 entry', (await lib.getByText('1 of 2 selected').count()) === 1 && (await lib.getByRole('button', { name: 'Add 1 entry to my library' }).count()) === 1);
  await lib.getByRole('button', { name: 'Add 1 entry to my library' }).click(); await sleep(400);
  const status = lib.getByRole('status').filter({ hasText: 'Added 1 entry' });
  check('result is announced (role=status) and says Added 1 entry', (await status.count()) === 1);
  check('result mentions undo', (await lib.getByText(/You can undo this/).count()) === 1);
  await lib.getByRole('button', { name: 'Back to library' }).click(); await sleep(400);
  check('only the ticked entry is in the library', (await lib.getByText('Song a').count()) >= 1 && (await lib.getByText('Song b').count()) === 0);
  const undo = lib.getByRole('button', { name: 'Undo last change' });
  check('Undo is enabled', await undo.isEnabled());
  await undo.click(); await sleep(400);
  check('Undo removed the recovered entry', (await lib.getByText('Song a').count()) === 0);
  // the preserved copy survives everything
  const kept = await page.evaluate(() => localStorage.getItem('nocturne.lyricsLibrary.v1.corrupt'));
  check('the set-aside copy is still stored after recovery + undo', typeof kept === 'string' && kept.length > 50);
  await page.evaluate(() => localStorage.clear());
  await app.close();
  const n = results.filter(Boolean).length;
  console.log(`${n}/${results.length} checks passed`);
  process.exit(n === results.length ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
