import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// The API is proxied, so the browser sees one origin. The refresh cookie then works without CORS.
// "dotnet run" listens on 5080. For the API in Docker, set API_URL=http://localhost:8080.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: { '/api': process.env['API_URL'] ?? 'http://localhost:5080' },
  },
  test: { environment: 'jsdom' },
});
