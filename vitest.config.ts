import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['framework/**/*.test.ts', 'tools/**/*.test.ts', 'projects/**/*.test.ts'],
    environment: 'node',
    restoreMocks: true,
  },
});
