import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Proxying /api keeps the browser on a single origin in development, so the
// auth cookie is first-party and no CORS preflight is involved.
export default defineConfig({
  plugins: [react()],
  server: {
    // Bind IPv4 loopback explicitly: Vite's default resolves to ::1 on Windows,
    // which some clients cannot reach.
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
})
