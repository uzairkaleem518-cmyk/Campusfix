// Vitest settings for the API tests. Every test file builds its own in-memory SQLite
// database (see tests/helpers.js), so the real campusfix.db is never touched.
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    testTimeout: 15000
  }
});
