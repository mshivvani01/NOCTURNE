import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHANNEL_CLOSE,
  CHANNEL_ESCAPE_HANDLED,
  CHANNEL_INFO,
  CHANNEL_WINDOW_MINIMIZE,
  CHANNEL_WINDOW_STATE,
  CHANNEL_WINDOW_STATE_CHANGED,
  CHANNEL_WINDOW_TOGGLE_MAXIMIZE,
  PRODUCTION_CSP,
  isAllowedRequestUrl,
  isAppFileUrl,
  isTrustedPageUrl,
  parseDevUrl,
} from '../../electron/security';

const read = (p: string) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const INDEX = 'file:///C:/Apps/NOCTURNE/resources/app.asar/dist/index.html';

describe('dev URL handling', () => {
  it('accepts loopback http only', () => {
    expect(parseDevUrl('http://127.0.0.1:5173')).not.toBeNull();
    expect(parseDevUrl('http://localhost:5173')).not.toBeNull();
    expect(parseDevUrl('https://127.0.0.1:5173')).toBeNull();
    expect(parseDevUrl('http://evil.example.com')).toBeNull();
    expect(parseDevUrl('file:///etc/passwd')).toBeNull();
    expect(parseDevUrl('not a url')).toBeNull();
    expect(parseDevUrl(undefined)).toBeNull();
  });
  it('does not treat a longer port / lookalike host as the dev origin', () => {
    const dev = parseDevUrl('http://127.0.0.1:5173')!;
    expect(isTrustedPageUrl('http://127.0.0.1:5173/', dev, INDEX)).toBe(true);
    expect(isTrustedPageUrl('http://127.0.0.1:51730/', dev, INDEX)).toBe(false);
    expect(isTrustedPageUrl('http://127.0.0.1:5173.evil.com/', dev, INDEX)).toBe(false);
    expect(isTrustedPageUrl(INDEX, dev, INDEX)).toBe(false);
  });
});

describe('production navigation policy', () => {
  it('trusts only the packaged index.html', () => {
    expect(isTrustedPageUrl(INDEX, null, INDEX)).toBe(true);
    expect(isTrustedPageUrl(`${INDEX}#x`, null, INDEX)).toBe(true);
    expect(isAppFileUrl('file:///C:/Users/me/secret.html', INDEX)).toBe(false);
    expect(isTrustedPageUrl('https://example.com', null, INDEX)).toBe(false);
    expect(isTrustedPageUrl('javascript:alert(1)', null, INDEX)).toBe(false);
  });
  it('blocks every network request in production', () => {
    expect(isAllowedRequestUrl('https://example.com/a.js', null)).toBe(false);
    expect(isAllowedRequestUrl('http://127.0.0.1:5173/', null)).toBe(false);
    expect(isAllowedRequestUrl('ws://127.0.0.1:5173/', null)).toBe(false);
    expect(isAllowedRequestUrl('file:///app/dist/assets/index.js', null)).toBe(true);
    expect(isAllowedRequestUrl('data:image/png;base64,AAAA', null)).toBe(true);
    expect(isAllowedRequestUrl('garbage', null)).toBe(false);
  });
  it('allows only the dev origin (http + ws) in development', () => {
    const dev = parseDevUrl('http://127.0.0.1:5173')!;
    expect(isAllowedRequestUrl('http://127.0.0.1:5173/src/main.tsx', dev)).toBe(true);
    expect(isAllowedRequestUrl('ws://127.0.0.1:5173/', dev)).toBe(true);
    expect(isAllowedRequestUrl('https://example.com', dev)).toBe(false);
  });
});

describe('Content-Security-Policy', () => {
  it('forbids remote code, network and plugins', () => {
    expect(PRODUCTION_CSP).toContain("default-src 'self'");
    expect(PRODUCTION_CSP).toContain("script-src 'self'");
    expect(PRODUCTION_CSP).toContain("connect-src 'none'");
    expect(PRODUCTION_CSP).toContain("object-src 'none'");
    expect(PRODUCTION_CSP).not.toMatch(/script-src[^;]*unsafe-(inline|eval)/);
    expect(PRODUCTION_CSP).not.toMatch(/https?:|\*/);
  });
});

describe('Electron main / preload configuration', () => {
  const main = read('electron/main.ts');
  const preload = read('electron/preload.ts');

  it('keeps the secure webPreferences', () => {
    expect(main).toMatch(/contextIsolation:\s*true/);
    expect(main).toMatch(/nodeIntegration:\s*false/);
    expect(main).toMatch(/sandbox:\s*true/);
    expect(main).toMatch(/webSecurity:\s*true/);
    expect(main).toMatch(/webviewTag:\s*false/);
    expect(main).not.toMatch(/nodeIntegration:\s*true/);
    expect(main).not.toMatch(/contextIsolation:\s*false/);
    expect(main).not.toMatch(/sandbox:\s*false/);
  });
  it('has no auto-start or background-persistence hooks', () => {
    expect(main).not.toMatch(/setLoginItemSettings|openAtLogin|new Tray\(/);
    expect(main).toMatch(/window-all-closed/);
  });
  it('preload exposes exactly the whitelisted API, on channels that match security.ts', () => {
    for (const ch of [CHANNEL_CLOSE, CHANNEL_ESCAPE_HANDLED, CHANNEL_INFO, CHANNEL_WINDOW_MINIMIZE, CHANNEL_WINDOW_TOGGLE_MAXIMIZE, CHANNEL_WINDOW_STATE, CHANNEL_WINDOW_STATE_CHANGED]) {
      expect(preload).toContain(`'${ch}'`);
    }
    expect(preload.match(/exposeInMainWorld/g)).toHaveLength(1);
    const keys = [...(/Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(preload)?.[1] ?? '').matchAll(/^[ ]{2}(\w+):/gm)].map((m) => m[1]);
    expect(keys.sort()).toEqual(['cancelLyrics', 'getAppInfo', 'getLyricsProviders', 'getMediaState', 'getWindowState', 'importLyricsFile', 'loadLyrics', 'minimizeWindow', 'notifyEscapeHandled', 'onMediaState', 'onWindowState', 'openLibraryBackup', 'requestClose', 'saveDiagnosticsReport', 'saveLibraryBackup', 'searchLyrics', 'toggleMaximizeWindow']);
    expect(preload).not.toMatch(/require\(|process\.|exposeInMainWorld\([^)]*ipcRenderer/);
    expect(preload).not.toMatch(/import .* from '(?!electron')/);
    // fixed channel list: 4 sends (close, minimize, maximize, lyrics-cancel), 10 invokes (window-state, app-info, media-get, lyrics-import, library-backup-open, library-backup-save, diagnostics-save, lyrics-providers, lyrics-search, lyrics-load), 2 subscriptions (+ removal); channel names are literals, never variables
    expect(preload.match(/ipcRenderer\.send\('/g)).toHaveLength(5);
    expect(preload.match(/ipcRenderer\.invoke\('/g)).toHaveLength(10);
    expect(preload.match(/ipcRenderer\.on\('/g)).toHaveLength(2);
    expect(preload.match(/ipcRenderer\.(send|invoke|on)\((?!')/g)).toBeNull();
  });
  it('preload only forwards a validated { maximized: boolean } and never the IPC event object', () => {
    expect(preload).toMatch(/typeof \(?state as WindowState\)?\.maximized === 'boolean'|typeof \(state as WindowState\)\.maximized === 'boolean'/);
    expect(preload).toMatch(/callback\(\{ maximized:/);
    expect(preload).not.toMatch(/callback\(_event|callback\(event/);
  });
  it('every IPC handler in main validates the sender and rejects payloads', () => {
    const handlers = main.match(/ipcMain\.(on|handle)\([\s\S]*?\n[ ]{2}\}\);/g) ?? [];
    expect(handlers).toHaveLength(15); // 2.0.3: +1 for nocturne:escape-handled
    for (const h of handlers) {
      expect(h).toMatch(/isTrustedSender\(event\)/);
      // payload-free channels reject any payload; the three lyrics-lookup channels and the backup-save channel parse theirs strictly instead
      expect(h).toMatch(/isEmptyPayload\(args\)|parse(Search|Load|Cancel)Request\(args\)|parseBackupSaveRequest\(args\)|parseDiagnosticsSaveRequest\(args\)/);
    }
  });
  it('window state events are only sent to the main window, with a state object', () => {
    expect(main).toMatch(/win\.webContents\.send\(CHANNEL_WINDOW_STATE_CHANGED, state\)/);
    expect(main.match(/webContents\.send\(/g)).toHaveLength(2); // window state + media state, both to the main window only
  });
  it('the window is a resizable frameless window (custom title bar) and is not forced full-screen or always-on-top', () => {
    expect(main).toMatch(/frame:\s*false/);
    expect(main).toMatch(/minimizable:\s*true/);
    expect(main).toMatch(/maximizable:\s*true/);
    expect(main).not.toMatch(/fullscreen:\s*!?windowed|alwaysOnTop:\s*true|kiosk:\s*true/);
  });
});

describe('Windows packaging configuration', () => {
  const pkg = JSON.parse(read('package.json'));
  const b = pkg.build;
  it('uses a supported Electron major (>= 43) and electron-builder 26+', () => {
    expect(Number(pkg.devDependencies.electron.replace(/^[^\d]*/, '').split('.')[0])).toBeGreaterThanOrEqual(43);
    expect(Number(pkg.devDependencies['electron-builder'].replace(/^[^\d]*/, '').split('.')[0])).toBeGreaterThanOrEqual(26);
  });
  it('configures a branded NSIS installer with shortcuts and directory choice', () => {
    expect(b.productName).toBe('NOCTURNE Public Beta');
    expect(b.win.target[0].target).toBe('nsis');
    expect(b.nsis.oneClick).toBe(false);
    expect(b.nsis.allowToChangeInstallationDirectory).toBe(true);
    expect(b.nsis.createDesktopShortcut).toBeTruthy();
    expect(b.nsis.createStartMenuShortcut).toBe(true);
    // 1.9.1: the user's local lyrics library lives in app data; uninstall/upgrade must never delete it automatically.
    expect(b.nsis.deleteAppDataOnUninstall).toBe(false);
  });
  it('references icons and packaged assets that exist', () => {
    for (const f of [b.win.icon, b.nsis.installerIcon, b.nsis.uninstallerIcon, 'build/icon.png']) {
      expect(existsSync(new URL(`../../${f}`, import.meta.url)), f).toBe(true);
    }
    expect(b.files).toEqual(expect.arrayContaining(['dist/**/*', 'dist-electron/**/*', 'build/icon.png']));
    expect(pkg.main).toBe('dist-electron/main.js');
  });
  it('has one well-formed version, identical in package.json and package-lock.json', () => {
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+$/);
    const lock = JSON.parse(read('package-lock.json'));
    expect(lock.version).toBe(pkg.version);
    expect(lock.packages[''].version).toBe(pkg.version);
  });
  it('disables dangerous Electron fuses', () => {
    expect(b.electronFuses.runAsNode).toBe(false);
    expect(b.electronFuses.enableNodeOptionsEnvironmentVariable).toBe(false);
    expect(b.electronFuses.enableNodeCliInspectArguments).toBe(false);
  });
});

describe('CSP strictness', () => {
  it('does not allow inline styles or scripts', () => {
    expect(PRODUCTION_CSP).not.toContain('unsafe-inline');
    expect(PRODUCTION_CSP).not.toContain('unsafe-eval');
  });
});

describe('1.6 music-awareness security', () => {
  const main = read('electron/main.ts');
  const preload = read('electron/preload.ts');
  const pkg = JSON.parse(read('package.json'));

  it('keeps every Electron security fuse and sandbox setting', () => {
    expect(pkg.build.electronFuses).toEqual({ runAsNode: false, enableNodeOptionsEnvironmentVariable: false, enableNodeCliInspectArguments: false, onlyLoadAppFromAsar: true });
    expect(main).toMatch(/contextIsolation:\s*true/);
    expect(main).toMatch(/sandbox:\s*true/);
    expect(read('electron/security.ts')).toContain("connect-src 'none'");
  });
  it('new channels are literal in the preload and match security.ts', () => {
    expect(preload).toContain("'nocturne:media-get'");
    expect(preload).toContain("'nocturne:media-state-changed'");
    expect(preload).toContain("'nocturne:lyrics-import'");
    const sec = read('electron/security.ts');
    expect(sec).toContain("CHANNEL_MEDIA_GET = 'nocturne:media-get'");
    expect(sec).toContain("CHANNEL_MEDIA_STATE_CHANGED = 'nocturne:media-state-changed'");
    expect(sec).toContain("CHANNEL_LYRICS_IMPORT = 'nocturne:lyrics-import'");
  });
  it('the lyrics-import call carries no renderer-controlled path or argument', () => {
    expect(preload).toMatch(/importLyricsFile:\s*async\s*\(\):\s*Promise<unknown>\s*=>\s*cleanImport\(await ipcRenderer\.invoke\('nocturne:lyrics-import'\)\)/);
    expect(main).toMatch(/dialog\.showOpenDialog/);
    expect(main).toMatch(/isEmptyPayload\(args\)/);
    expect(preload).not.toMatch(/readFile|createReadStream|fs\./);
  });
  it('introduces no credentials, audio capture, scraping or remote code', () => {
    const files = ['electron/main.ts', 'electron/preload.ts', 'electron/media/windowsMediaProvider.ts', 'electron/media/smtcScript.ts', 'src/services/musicSession.ts', 'src/providers/lyrics/localLibraryProvider.ts', 'src/providers/media/ipcMediaProvider.ts'];
    for (const f of files) {
      const src = read(f);
      expect(src, f).not.toMatch(/oauth|client_secret|access_token|getUserMedia|desktopCapturer|AudioClient|audio.?loopback|fetch\(|XMLHttpRequest|WebSocket|eval\(|new Function\(|innerHTML|child_process\.exec\(|shell:\s*true/i);
    }
  });
  it('only the fixed PowerShell binary is launched, never a renderer-supplied command', () => {
    const src = read('electron/media/windowsMediaProvider.ts');
    expect(src).toContain("'powershell.exe'");
    expect(src).toMatch(/shell:\s*false/);
    expect(src).toMatch(/windowsHide:\s*true/);
  });
});
