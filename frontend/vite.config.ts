import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) {
            return 'react-vendor'
          }
        },
      },
    },
  },
  server: {
    allowedHosts: [
      'vividly-greyhound-coffee.ngrok-free.dev',
      'weather-application-t633.onrender.com',
      '.onrender.com',
    ],

    proxy: {
      '/api': {
        // target: 'https://weather-application-backend-5fb0.onrender.com',
        target:"http://127.0.0.1:8000",
        changeOrigin: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
      },
    },
  },
})