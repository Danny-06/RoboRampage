import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative asset paths, so the built game runs from any folder of a web server.
  base: './',
  // Fixed address and ports: the smoke tests and the comparison tooling rely on them.
  server: { host: '127.0.0.1', port: 5317, strictPort: true },
  preview: { host: '127.0.0.1', port: 5318, strictPort: true },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
