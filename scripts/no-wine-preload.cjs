// Linux-without-Wine helper: makes electron-builder extract the NSIS uninstaller statically
// (UninstallerReader, normally used on macOS Catalina) instead of running the stub installer under Wine.
// Use only when Wine is unavailable/broken:  node -r ./scripts/no-wine-preload.cjs node_modules/electron-builder/cli.js --win --x64
// On Windows (or a working Wine) just use `npm run dist`.
const m = require('app-builder-lib/out/util/macosVersion');
m.isMacOsCatalina = () => true;
