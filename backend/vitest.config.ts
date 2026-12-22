import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts'],
    // Integration tests share one test database and truncate tables between tests.
    fileParallelism: false,
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
