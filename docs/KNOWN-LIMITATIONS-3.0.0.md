# Known limitations 3.0.0
1. No Windows or Spotify acceptance has been run; no installer exists (BLOCKED).
2. Constellation, UI, accessibility (screen reader, contrast) and performance were not re-audited or measured in this release.
3. Album artwork is not implemented. Online lyrics providers are compiled in but dormant (off unless an operator enables them via environment variables). Library limit 200 entries.
4. ASAR integrity fuse is off (unverifiable here). Unsigned installer.
5. `[01:23:45]` is now hundredths, not hours (behaviour change, NOC-300-02).
6. The audit was targeted, not complete (see MASTER-AUDIT-3.0.0.md "Scope").
