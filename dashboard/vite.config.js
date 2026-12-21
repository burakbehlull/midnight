import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 8000,
    allowedHosts: true
  },
  optimizeDeps: {
    exclude: ['fs', 'path', 'os']
  },
  build: {
    rollupOptions: {
      external: ['fs', 'path', 'os']
    }
  }
})
