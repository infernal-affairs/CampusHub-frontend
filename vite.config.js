import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true
      },
      '/cma-weather': {
        target: 'https://weather.cma.cn',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/cma-weather/, ''),
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://weather.cma.cn/',
          'Accept': 'application/json'
        }
      }
    }
  }
})
