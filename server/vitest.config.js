import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: './tests/globalSetup.js',
    env: {
      NODE_ENV: 'test',
      MONGODB_URI: 'mongodb://unused-in-tests',
      JWT_SECRET: 'test-only-secret-that-is-32-chars-long',
    },
  },
});
