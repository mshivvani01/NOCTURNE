# NOCTURNE 2.1.0 — Security audit

**Status: NOT PERFORMED.**

main.ts, preload.ts, security.ts, fuses and IPC validation were not re-audited; the 2.0.1 audit remains the latest actual audit. The new code adds no IPC channel and reuses the existing validated save/open backup channels (`saveLibraryBackup`), but that reuse was not exercised in Electron.
