// Linux/CI end-to-end check of the lyrics-import IPC path in REAL Electron (run `npm run build` first):
//   xvfb-run -a bash -c 'NODE_PATH=<dir containing playwright> node scripts/smoke-import.cjs'
// The native open dialog cannot be driven headlessly, so the main-process `dialog.showOpenDialog` is replaced by a stub that
// returns a chosen path. Everything after the dialog (stat/read/validate/sanitise, preload re-validation) is the real code.
// Also checks the media bridge on a non-Windows platform. This is NOT a Windows test and does not touch SMTC.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { _electron } = require('playwright');
const root = path.join(__dirname, '..');
const results = [];
const check = (name, ok, extra = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nocturne-import-'));
  const w = (n, data) => { const p = path.join(dir, n); fs.writeFileSync(p, data); return p; };
  const files = {
    lrc: w('Artist - Song.lrc', '[ti:Song]\n[ar:Artist]\n[00:01.00]hello\u0007 world\r\n[00:05.00]second line'),
    txt: w('plain.TXT', '\ufefffirst\r\nsecond\u202e line'),
    exe: w('evil.exe', 'MZ'),
    double: w('song.lrc.exe', '[00:01.00]x'),
    big: w('big.txt', 'a'.repeat(256 * 1024 + 1)),
    exact: w('exact.txt', 'a'.repeat(256 * 1024)),
    bin: w('bin.txt', Buffer.from([0x41, 0x00, 0x42])),
    utf16: w('u16.txt', Buffer.from([0xff, 0xfe, 0x41, 0x00])),
    badutf8: w('bad.txt', Buffer.from([0xc3, 0x28])),
    empty: w('empty.txt', ''),
    tamil: w('tamil.txt', 'வணக்கம் உலகம்'),
  };
  const subdir = path.join(dir, 'folder.txt');
  fs.mkdirSync(subdir);

  const app = await _electron.launch({ executablePath: require('electron'), args: [root, '--no-sandbox', '--disable-gpu'], cwd: root });
  const page = await app.firstWindow();
  await page.waitForLoadState('load');
  await sleep(1500);

  const pick = async (mode, p) => {
    await app.evaluate(({ dialog }, { mode, p }) => {
      dialog.showOpenDialog = async () => (mode === 'cancel' ? { canceled: true, filePaths: [] } : mode === 'multi' ? { canceled: false, filePaths: [p, p] } : { canceled: false, filePaths: [p] });
    }, { mode, p });
    return page.evaluate(() => window.nocturne.importLyricsFile());
  };

  let r = await pick('one', files.lrc);
  check('.lrc imports, kind=lrc, base name only, control char stripped, CRLF normalised', r.ok === true && r.kind === 'lrc' && r.fileName === 'Artist - Song.lrc' && r.text.includes('hello world\n[00:05.00]') && !r.text.includes('\u0007'), JSON.stringify(r).slice(0, 90));
  check('response carries no filesystem path', !JSON.stringify(r).includes(dir) && Object.keys(r).sort().join() === 'fileName,kind,ok,text');
  r = await pick('one', files.txt);
  check('.TXT imports (case-insensitive), BOM and bidi override removed', r.ok === true && r.kind === 'txt' && r.text === 'first\nsecond line', JSON.stringify(r.text));
  r = await pick('one', files.tamil);
  check('Tamil text survives intact', r.ok === true && r.text === 'வணக்கம் உலகம்');
  r = await pick('one', files.exact);
  check('file exactly at the size limit is accepted', r.ok === true);
  for (const [k, label] of [['exe', '.exe rejected'], ['double', 'song.lrc.exe rejected'], ['big', 'oversize rejected'], ['bin', 'binary (NUL) rejected'], ['utf16', 'UTF-16 rejected'], ['badutf8', 'invalid UTF-8 rejected'], ['empty', 'empty rejected']]) {
    r = await pick('one', files[k]);
    check(label, r.ok === false && typeof r.error === 'string' && r.error.length > 0 && !r.error.includes(dir), r.error);
  }
  r = await pick('one', subdir);
  check('a directory named *.txt is rejected (not a regular file)', r.ok === false, r.error);
  r = await pick('one', path.join(dir, 'missing.txt'));
  check('a missing file gives a generic error without leaking the path', r.ok === false && !r.error.includes(dir), r.error);
  r = await pick('cancel');
  check('cancel -> { canceled: true }', r.canceled === true && Object.keys(r).length === 1);
  r = await pick('multi', files.lrc);
  check('more than one selected path -> canceled', r.canceled === true);

  const media = await page.evaluate(() => window.nocturne.getMediaState());
  check('media bridge on a non-Windows platform reports unavailable/unsupported-platform', process.platform === 'win32' || (media && media.provider === 'unavailable' && media.reason === 'unsupported-platform' && media.session === false), JSON.stringify(media));

  await app.close().catch(() => undefined);
  fs.rmSync(dir, { recursive: true, force: true });
  const passed = results.filter(Boolean).length;
  console.log(`${passed}/${results.length} checks passed`);
  process.exit(passed === results.length ? 0 : 1);
})().catch((e) => { console.error('FATAL', e); process.exit(2); });
