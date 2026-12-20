import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { NODE_ENV: 'test', JWT_SECRET: 'test-secret' },
    // Downloading MongoDB on the very first run can take a while.
    hookTimeout: 120_000,
  },
});
