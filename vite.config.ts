import { defineConfig } from 'vitest/config';

// GitHub Pages serves the site under /kaizen-game/.
export default defineConfig({
  base: '/kaizen-game/',
  build: { target: 'es2020', chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node' }
});
