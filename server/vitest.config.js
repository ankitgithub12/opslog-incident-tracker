import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // The first run downloads a MongoDB binary, which can take a while.
    hookTimeout: 300_000,
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://unused-in-tests',
      JWT_SECRET: 'test-only-secret-that-is-32-chars-long',
    },
  },
});
