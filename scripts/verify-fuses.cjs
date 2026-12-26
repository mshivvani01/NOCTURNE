// Asserts the Electron security fuses of a built app (works for the Windows .exe from any OS):
//   node scripts/verify-fuses.cjs release/win-unpacked/NOCTURNE.exe
const { getCurrentFuseWire, FuseV1Options } = require('@electron/fuses');
const FuseState = { ENABLE: 0x31, DISABLE: 0x30 }; // values of @electron/fuses' FuseState (not exported by the CJS entry)
const exe = process.argv[2];
if (!exe) { console.error('usage: node scripts/verify-fuses.cjs <electron executable>'); process.exit(2); }
// Expected = the shipped configuration. Each line was tested on a production package (see docs/PHASE-1.3-REPORT.md).
const expected = {
  RunAsNode: false,
  EnableNodeOptionsEnvironmentVariable: false,
  EnableNodeCliInspectArguments: false,
  OnlyLoadAppFromAsar: true,
  GrantFileProtocolExtraPrivileges: true, // MUST stay on: the app is loaded from file://; turning it off breaks startup (tested).
  EnableEmbeddedAsarIntegrityValidation: false, // built+verified as a fuse only; NOT run on Windows -> left off (opt-in: npm run dist:hardened).
};
(async () => {
  const wire = await getCurrentFuseWire(exe);
  let bad = 0;
  for (const [name, want] of Object.entries(expected)) {
    const got = wire[FuseV1Options[name]] === FuseState.ENABLE;
    const ok = got === want; if (!ok) bad++;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name.padEnd(40)} ${got ? 'enabled' : 'disabled'} (expected ${want ? 'enabled' : 'disabled'})`);
  }
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
