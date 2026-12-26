export {};

declare global {
  interface Window {
    /** Restricted bridge exposed by electron/preload.ts. Undefined in a plain browser. */
    nocturne?: {
      requestClose: () => void;
      /** 2.0.3: Escape was consumed by a panel; cancels the main-process force-quit watchdog. */
      notifyEscapeHandled: () => void;
      minimizeWindow: () => void;
      toggleMaximizeWindow: () => void;
      getWindowState: () => Promise<{ maximized: boolean }>;
      /** Returns an unsubscribe function. */
      onWindowState: (callback: (state: { maximized: boolean }) => void) => () => void;
      /** Latest sanitised media state from the main process (null until known). */
      getMediaState: () => Promise<unknown>;
      /** Returns an unsubscribe function. */
      onMediaState: (callback: (state: unknown) => void) => () => void;
      /** Opens the native file dialog in the main process; the renderer never supplies a path. */
      importLyricsFile: () => Promise<unknown>;
      /** Native open/save dialogs for library backups (2.0.0); the renderer never supplies a path. */
      openLibraryBackup: () => Promise<unknown>;
      saveLibraryBackup: (json: string) => Promise<unknown>;
      /** Native save dialog for the redacted diagnostics report (text only; no path from the renderer). */
      saveDiagnosticsReport: (text: string) => Promise<unknown>;
      /** Online lyrics providers compiled into this build (dormant in 1.8.0 unless configured). */
      getLyricsProviders: () => Promise<unknown>;
      /** Title/artist/album/duration only. The main process performs any network call. */
      searchLyrics: (request: unknown) => Promise<unknown>;
      loadLyrics: (request: unknown) => Promise<unknown>;
      cancelLyrics: (requestId: string) => void;
      getAppInfo: () => Promise<{ version: string; isDev: boolean }>;
    };
  }
}
