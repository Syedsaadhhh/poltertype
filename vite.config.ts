import { defineConfig } from 'vitest/config';

// Relative base so the build runs from any static path (R13.2).
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
