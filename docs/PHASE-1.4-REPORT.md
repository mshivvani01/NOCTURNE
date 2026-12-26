# NOCTURNE Phase 1.4 — Release candidate and Windows installer

Version **1.4.0** (package.json and package-lock.json synchronised; root `version` and `packages[""].version` both 1.4.0).
Verdict: **Release candidate, not fully release-verified** — installer built, but Windows tests have not been executed.

Delivered: version bump; README rewritten to match 1.3 implementation and 1.4 release; dependency audit fixed (6 → 0 advisories) without
`--force` and with electron-builder 26.18 kept; fuses re-verified on the Windows exe; ASAR-integrity investigated (stays off); Windows x64 NSIS
installer built; `scripts/verify-windows.ps1` extended; `build.publish: null` set (no updater; also avoids an update-metadata crash);
new scripts `dist:linux-nowine`, `audit:prod`. No application source changed; no Spotify integration.

See `SECURITY-AUDIT-1.4.md` and `TEST-REPORT-1.4.md`.

## Not done / needs follow-up
1. Run `scripts\verify-windows.ps1` on Windows (all of §5 of the brief).
2. Rebuild with `npm run dist` on Windows for the canonical artifact (this one used the no-Wine path).
3. Code signing certificate.
4. Decide on `dist:hardened` (ASAR integrity fuse) after Windows testing.
