import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Same origin for the browser: no CORS setup, and the session cookie just works.
    proxy: { '/api': process.env.API_URL ?? 'http://localhost:5000' },
  },
  test: { environment: 'jsdom' },
});
