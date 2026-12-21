// Vite configuration.
// In development the React app runs on port 5173 and every /api request is forwarded
// (proxied) to the Express server on port 3000, so the browser only talks to one origin
// and the session cookie works without any CORS setup.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:3000'
    }
  },
  build: {
    outDir: 'dist'
  },
  // Vitest + React Testing Library: components run in a simulated browser (jsdom).
  test: {
    environment: 'jsdom',
    include: ['src/tests/**/*.test.jsx'],
    setupFiles: ['./src/tests/setup.js']
  }
});
