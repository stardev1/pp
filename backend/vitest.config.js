import { existsSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

// Load ../.env for local runs. In CI the variables come from the workflow instead.
if (existsSync('../.env')) process.loadEnvFile('../.env');

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    globalSetup: ['tests/global-setup.js'],
    // The tests share one real database, so run the files one at a time.
    fileParallelism: false,
    testTimeout: 10_000,
  },
});
