// Builds the Phase 3 parity page (tests/parity) to ../build/parity, for tools/asset_parity.mjs.
import path from 'node:path';
import { defineConfig } from 'vite';
import { pixiAlias } from './vite.config.ts';

export default defineConfig({
  root: path.resolve(import.meta.dirname, 'tests/parity'),
  base: './',
  publicDir: false,
  resolve: { alias: pixiAlias },
  build: {
    outDir: path.resolve(import.meta.dirname, '../build/parity'),
    emptyOutDir: true,
    sourcemap: true,
    chunkSizeWarningLimit: 4000,
  },
  logLevel: 'warn',
});
