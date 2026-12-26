# Security audit - delta from 1.9.1 (2.0.0)

Not re-verified in a running app. Changes:
- Two new IPC invoke channels. `library-backup-open`: sender check + empty payload; main shows the open dialog, reads at most 4 MB through one handle, UTF-8 + format check. `library-backup-save`: sender check + exactly one string argument, <= 4 MB, must be a NOCTURNE backup JSON; main shows the save dialog and writes the user-chosen path. The renderer never supplies or receives a path. Preload re-validates both directions and exposes two more frozen functions.
- Downloads remain denied; Node integration, sandbox, CSP and fuses untouched.
- Diagnostics report excludes lyrics, paths, credentials; exported text omits track names by default.
- Residual: the save dialog writes wherever the user picks (intended). Backup text is parsed as JSON data only.
Tests updated deliberately (handler/invoke counts, API key list); none removed.
