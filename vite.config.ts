import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { PRODUCTION_CSP } from './electron/security';

/** Strict Content-Security-Policy (single source: electron/security.ts), applied to the production build only. */
const productionCsp = (): Plugin => ({
  name: 'nocturne-csp',
  apply: 'build',
  transformIndexHtml(html) {
    return html.replace('<!--CSP-->', `<meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`);
  },
});

export default defineConfig({
  base: './',
  plugins: [react(), productionCsp()],
  build: { outDir: 'dist', emptyOutDir: true, target: 'chrome120', sourcemap: false },
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
});
