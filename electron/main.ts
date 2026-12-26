import { app, BrowserWindow, dialog, ipcMain, Menu, session } from 'electron';
import type { IpcMainEvent, IpcMainInvokeEvent } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  CHANNEL_CLOSE,
  CHANNEL_ESCAPE_HANDLED,
  CHANNEL_INFO,
  CHANNEL_LYRICS_CANCEL,
  CHANNEL_LYRICS_IMPORT,
  CHANNEL_LIBRARY_BACKUP_OPEN,
  CHANNEL_LIBRARY_BACKUP_SAVE,
  CHANNEL_DIAGNOSTICS_SAVE,
  CHANNEL_LYRICS_LOAD,
  CHANNEL_LYRICS_PROVIDERS,
  CHANNEL_LYRICS_SEARCH,
  CHANNEL_MEDIA_GET,
  CHANNEL_MEDIA_STATE_CHANGED,
  CHANNEL_WINDOW_MINIMIZE,
  CHANNEL_WINDOW_STATE,
  CHANNEL_WINDOW_STATE_CHANGED,
  CHANNEL_WINDOW_TOGGLE_MAXIMIZE,
  isAllowedRequestUrl,
  isEmptyPayload,
  isTrustedPageUrl,
  parseDevUrl,
} from './security';
import { lyricsKindFromName, MAX_LYRICS_BYTES, safeBaseName, validateLyricsFile } from './lyricsFile';
import type { LyricsFileResult } from './lyricsFile';
import { createEscapeGuard } from './escapeGuard';
import type { EscapeGuard } from './escapeGuard';
import { MAX_BACKUP_BYTES, parseBackupSaveRequest, validateBackupBytes } from './libraryBackup';
import type { BackupOpenResponse, BackupSaveResponse } from './libraryBackup';
import { parseDiagnosticsSaveRequest } from './diagnosticsExport';
import { writeFileAtomic } from './atomicWrite';
import { parseCancelRequest, parseLoadRequest, parseSearchRequest, sanitizeLoadResponse, sanitizeProviders, sanitizeSearchResponse } from './lyrics/lyricsProtocol';
import { LyricsService } from './lyrics/lyricsService';
import { DEFAULT_EXHAUSTED_RETRY_MS, WindowsMediaProvider } from './media/windowsMediaProvider';
import { createAcceptanceLogger } from './media/acceptanceLog';
import { createWindowControls, type WindowControls } from './windowControls';

const APP_ID = 'com.nocturne.publicbeta';

/** Only honoured when running unpackaged, loopback http only, so a shipped build can never load a remote URL. */
const DEV_URL = !app.isPackaged ? parseDevUrl(process.env.NOCTURNE_DEV_URL) : null;
const APP_INDEX = path.join(__dirname, '..', 'dist', 'index.html');
const APP_INDEX_URL = pathToFileURL(APP_INDEX).href;

/** If the renderer cannot close the window itself (hung/crashed), Escape/close still ends the process. */
const FORCE_QUIT_MS = 2500;

let mainWindow: BrowserWindow | null = null;
let windowControls: WindowControls | null = null;
let stopWatchingWindow: (() => void) | null = null;
let quitting = false;
/** 3.1.0: null unless NOCTURNE_ACCEPTANCE_LOG is set (see electron/media/acceptanceLog.ts). Off for every normal run. */
const acceptanceLog = createAcceptanceLogger(process.env);
const mediaProvider = new WindowsMediaProvider({
  exhaustedRetryMs: DEFAULT_EXHAUSTED_RETRY_MS,
  onLifecycle: acceptanceLog ? (e) => acceptanceLog.lifecycle(e) : undefined,
});
/** Public beta: no network providers are registered, even when previous configuration or environment variables exist. */
const lyricsService = new LyricsService([]);
let importing = false;
let escapeGuard: EscapeGuard | null = null;

// Renderers are sandboxed by default (Electron >= 20); webPreferences below also states it explicitly.
if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

function quitApp(): void {
  if (quitting) return;
  quitting = true;
  acceptanceLog?.app('quit');
  mediaProvider.stop();
  app.quit();
  // app.quit() can be vetoed by a stuck window; guarantee the process really ends.
  setTimeout(() => app.exit(0), FORCE_QUIT_MS).unref();
}

/** Watchdog actions for the current window (2.0.3: cancellable; see electron/escapeGuard.ts). */
function forceQuitNow(): void {
  if (mainWindow && !mainWindow.isDestroyed()) mainWindow.destroy();
  quitApp();
}

function isTrustedSender(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
  if (!mainWindow || mainWindow.isDestroyed()) return false;
  if (event.sender !== mainWindow.webContents) return false;
  // Top-level frame only: a (never-created) iframe must not be able to drive the main process.
  if (!event.senderFrame || event.senderFrame !== mainWindow.webContents.mainFrame) return false;
  return isTrustedPageUrl(event.senderFrame.url, DEV_URL, APP_INDEX_URL);
}

function resolveIcon(): string | undefined {
  const candidates = [path.join(__dirname, '..', 'build', 'icon.png'), path.join(__dirname, '..', 'dist', 'icon.png')];
  return candidates.find((p) => fs.existsSync(p));
}

function createWindow(): void {
  const windowed = Boolean(DEV_URL) && process.env.NOCTURNE_WINDOWED === '1';
  const icon = resolveIcon();

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 720,
    minHeight: 480,
    resizable: true,
    minimizable: true,
    maximizable: true,
    fullscreenable: false,
    frame: false, // custom title bar in the renderer (drag region + minimize/maximize/close)
    backgroundColor: '#000000',
    show: false,
    autoHideMenuBar: true,
    title: 'NOCTURNE',
    ...(icon ? { icon } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInWorker: false,
      nodeIntegrationInSubFrames: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
      experimentalFeatures: false,
      webviewTag: false,
      spellcheck: false,
      devTools: Boolean(DEV_URL),
    },
  });

  const win = mainWindow;
  windowControls = createWindowControls(win);
  stopWatchingWindow = windowControls.watchState((state) => {
    if (!win.isDestroyed()) win.webContents.send(CHANNEL_WINDOW_STATE_CHANGED, state);
  });

  win.once('ready-to-show', () => {
    if (win.isDestroyed()) return;
    // Launch maximized (fills the work area, taskbar stays visible, Restore returns to 1280x720).
    if (!windowed) win.maximize();
    win.show();
  });
  escapeGuard?.dispose();
  const guard = createEscapeGuard(forceQuitNow, FORCE_QUIT_MS);
  escapeGuard = guard;
  win.on('closed', () => {
    guard.dispose();
    if (escapeGuard === guard) escapeGuard = null;
    stopWatchingWindow?.();
    stopWatchingWindow = null;
    windowControls = null;
    mainWindow = null;
  });

  // Escape is handled in the renderer (with a fade-out); this is the safety net if the renderer is unresponsive
  // or the page never received focus.
  win.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown' && input.key === 'Escape' && !input.isAutoRepeat) guard.keyPressed();
  });

  win.webContents.on('render-process-gone', (_e, details) => {
    console.error('[NOCTURNE] renderer process gone:', details.reason);
    quitApp();
  });
  win.webContents.on('unresponsive', () => guard.unresponsive());
  win.webContents.on('responsive', () => guard.responsive());
  win.webContents.on('did-fail-load', (_e, code, description, url) => {
    if (code === -3) return; // aborted navigation, harmless
    console.error(`[NOCTURNE] failed to load ${url}: ${description} (${code})`);
    quitApp();
  });

  if (DEV_URL) {
    void win.loadURL(DEV_URL.href);
  } else {
    void win.loadFile(APP_INDEX);
  }
}

function hardenSession(): void {
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  ses.setPermissionCheckHandler(() => false);
  ses.setDevicePermissionHandler(() => false);
  // NOCTURNE is fully offline: refuse every request that is not a local file/data/blob (or the dev server in dev).
  ses.webRequest.onBeforeRequest((details, callback) => {
    callback({ cancel: !isAllowedRequestUrl(details.url, DEV_URL) });
  });
  ses.on('will-download', (event) => event.preventDefault());
}

// --- Single instance, no background persistence ---------------------------------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  // --- Navigation / window hardening ------------------------------------------
  app.on('web-contents-created', (_event, contents) => {
    contents.setWindowOpenHandler(() => ({ action: 'deny' }));
    const guard = (details: { url: string; preventDefault: () => void }): void => {
      if (!isTrustedPageUrl(details.url, DEV_URL, APP_INDEX_URL)) details.preventDefault();
    };
    contents.on('will-navigate', guard);
    contents.on('will-frame-navigate', guard);
    contents.on('will-redirect', guard);
    contents.on('will-attach-webview', (event) => event.preventDefault());
  });

  // --- IPC (validated: sender must be our window, top frame and our page; no payload accepted) -----
  ipcMain.on(CHANNEL_CLOSE, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) return;
    escapeGuard?.closeRequested();
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.close();
    else quitApp();
  });
  ipcMain.on(CHANNEL_ESCAPE_HANDLED, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) return;
    escapeGuard?.handled();
  });
  ipcMain.on(CHANNEL_WINDOW_MINIMIZE, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) return;
    windowControls?.minimize();
  });
  ipcMain.on(CHANNEL_WINDOW_TOGGLE_MAXIMIZE, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) return;
    windowControls?.toggleMaximize();
  });
  ipcMain.handle(CHANNEL_WINDOW_STATE, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args) || !windowControls) throw new Error('Untrusted sender');
    return windowControls.getState();
  });
  ipcMain.handle(CHANNEL_INFO, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) throw new Error('Untrusted sender');
    return { version: app.getVersion(), isDev: Boolean(DEV_URL) };
  });

  ipcMain.handle(CHANNEL_MEDIA_GET, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) throw new Error('Untrusted sender');
    return mediaProvider.getState();
  });
  ipcMain.handle(CHANNEL_LYRICS_IMPORT, async (event, ...args: unknown[]): Promise<LyricsFileResult | { canceled: true }> => {
    if (!isTrustedSender(event) || !isEmptyPayload(args) || !mainWindow) throw new Error('Untrusted sender');
    if (importing) return { ok: false, error: 'An import is already in progress.' };
    importing = true;
    try {
      const pick = await dialog.showOpenDialog(mainWindow, {
        title: 'Import lyrics',
        properties: ['openFile'],
        filters: [{ name: 'Lyrics (.lrc, .txt)', extensions: ['lrc', 'txt'] }],
      });
      if (pick.canceled || pick.filePaths.length !== 1) return { canceled: true };
      const file = pick.filePaths[0];
      const name = safeBaseName(file);
      if (!lyricsKindFromName(name)) return { ok: false, error: 'Only .lrc and .txt files can be imported.' };
      // One handle for stat + read (no check-then-open race); never read more than the limit + 1 byte.
      const handle = await fs.promises.open(file, 'r');
      try {
        const stat = await handle.stat();
        if (!stat.isFile()) return { ok: false, error: 'That is not a regular file.' };
        if (stat.size > MAX_LYRICS_BYTES) return { ok: false, error: `The file is too large (limit ${Math.round(MAX_LYRICS_BYTES / 1024)} KB).` };
        const buffer = Buffer.alloc(MAX_LYRICS_BYTES + 1);
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
        return validateLyricsFile(name, buffer.subarray(0, bytesRead));
      } finally {
        await handle.close();
      }
    } catch (error) {
      console.error('[NOCTURNE] lyrics import failed:', error);
      return { ok: false, error: 'The file could not be read.' };
    } finally {
      importing = false;
    }
  });

  // Library backup (2.0.0). The renderer never supplies a path; dialogs and file access stay in the main process.
  ipcMain.handle(CHANNEL_LIBRARY_BACKUP_OPEN, async (event, ...args: unknown[]): Promise<BackupOpenResponse> => {
    if (!isTrustedSender(event) || !isEmptyPayload(args) || !mainWindow) throw new Error('Untrusted sender');
    if (importing) return { ok: false, error: 'An import is already in progress.' };
    importing = true;
    try {
      const pick = await dialog.showOpenDialog(mainWindow, {
        title: 'Restore lyrics library backup',
        properties: ['openFile'],
        filters: [{ name: 'NOCTURNE library backup (.json)', extensions: ['json'] }],
      });
      if (pick.canceled || pick.filePaths.length !== 1) return { canceled: true };
      const handle = await fs.promises.open(pick.filePaths[0], 'r');
      try {
        const stat = await handle.stat();
        if (!stat.isFile()) return { ok: false, error: 'That is not a regular file.' };
        if (stat.size > MAX_BACKUP_BYTES) return { ok: false, error: `The file is too large (limit ${Math.round(MAX_BACKUP_BYTES / 1024 / 1024)} MB).` };
        const buffer = Buffer.alloc(MAX_BACKUP_BYTES + 1);
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
        return validateBackupBytes(buffer.subarray(0, bytesRead));
      } finally {
        await handle.close();
      }
    } catch (error) {
      console.error('[NOCTURNE] library backup open failed:', error);
      return { ok: false, error: 'The file could not be read.' };
    } finally {
      importing = false;
    }
  });
  ipcMain.handle(CHANNEL_LIBRARY_BACKUP_SAVE, async (event, ...args: unknown[]): Promise<BackupSaveResponse> => {
    if (!isTrustedSender(event) || !mainWindow) throw new Error('Untrusted sender');
    const text = parseBackupSaveRequest(args);
    if (text === null) return { ok: false, error: 'The backup data was not valid.' };
    try {
      const pick = await dialog.showSaveDialog(mainWindow, {
        title: 'Save lyrics library backup',
        defaultPath: 'nocturne-library-backup.json',
        filters: [{ name: 'NOCTURNE library backup (.json)', extensions: ['json'] }],
      });
      if (pick.canceled || !pick.filePath) return { canceled: true };
      await writeFileAtomic(pick.filePath, text);
      return { ok: true };
    } catch (error) {
      console.error('[NOCTURNE] library backup save failed:', error);
      return { ok: false, error: 'The backup could not be saved.' };
    }
  });

  ipcMain.handle(CHANNEL_DIAGNOSTICS_SAVE, async (event, ...args: unknown[]): Promise<BackupSaveResponse> => {
    if (!isTrustedSender(event) || !mainWindow) throw new Error('Untrusted sender');
    const text = parseDiagnosticsSaveRequest(args);
    if (text === null) return { ok: false, error: 'The report was not valid.' };
    try {
      const pick = await dialog.showSaveDialog(mainWindow, {
        title: 'Save redacted diagnostics report',
        defaultPath: 'nocturne-diagnostics.txt',
        filters: [{ name: 'Text (.txt)', extensions: ['txt'] }],
      });
      if (pick.canceled || !pick.filePath) return { canceled: true };
      await writeFileAtomic(pick.filePath, text);
      return { ok: true };
    } catch (error) {
      console.error('[NOCTURNE] diagnostics save failed:', error);
      return { ok: false, error: 'The report could not be saved.' };
    }
  });

  // Online lyrics (1.7): sender is checked first, then the payload is parsed strictly; anything else is refused.
  ipcMain.handle(CHANNEL_LYRICS_PROVIDERS, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event) || !isEmptyPayload(args)) throw new Error('Untrusted sender');
    return sanitizeProviders(lyricsService.listProviders());
  });
  ipcMain.handle(CHANNEL_LYRICS_SEARCH, async (event, ...args: unknown[]) => {
    if (!isTrustedSender(event)) throw new Error('Rejected lyrics request');
    const req = parseSearchRequest(args);
    if (!req) throw new Error('Rejected lyrics request');
    return sanitizeSearchResponse(await lyricsService.search(req));
  });
  ipcMain.handle(CHANNEL_LYRICS_LOAD, async (event, ...args: unknown[]) => {
    if (!isTrustedSender(event)) throw new Error('Rejected lyrics request');
    const req = parseLoadRequest(args);
    if (!req) throw new Error('Rejected lyrics request');
    return sanitizeLoadResponse(await lyricsService.load(req));
  });
  ipcMain.on(CHANNEL_LYRICS_CANCEL, (event, ...args: unknown[]) => {
    if (!isTrustedSender(event)) return;
    const req = parseCancelRequest(args);
    if (!req) return;
    lyricsService.cancel(req.requestId);
  });

  void app.whenReady().then(() => {
    acceptanceLog?.app('start', { electron: process.versions.electron, node: process.versions.node, appVersion: app.getVersion() });
    mediaProvider.subscribe((state) => {
      acceptanceLog?.state(state);
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send(CHANNEL_MEDIA_STATE_CHANGED, state);
    });
    mediaProvider.start();
    Menu.setApplicationMenu(null);
    hardenSession();
    createWindow();
  });

  // Closing the window always ends the process; nothing stays resident (no tray, no login item).
  app.on('window-all-closed', quitApp);
  // Safety nets: whichever way the app ends (OS shutdown, app.quit from elsewhere), the PowerShell helper that
  // NOCTURNE itself started is stopped. Spotify and every other app are never touched.
  app.on('before-quit', () => mediaProvider.stop());
  app.on('will-quit', () => mediaProvider.stop());
  app.on('child-process-gone', (_e, details) => {
    if (details.type === 'GPU' && details.reason !== 'clean-exit') console.error('[NOCTURNE] GPU process gone:', details.reason);
  });
}

process.on('uncaughtException', (error) => {
  console.error('[NOCTURNE] uncaught exception in main process:', error);
  quitApp();
});
process.on('unhandledRejection', (reason) => {
  console.error('[NOCTURNE] unhandled rejection in main process:', reason);
});
