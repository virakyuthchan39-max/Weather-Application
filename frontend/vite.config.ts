import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss()
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return 'vendor'; 
          }
        },
      },
    },
  },
  server: {
    allowedHosts: [
      "vividly-greyhound-coffee.ngrok-free.dev",
      "weather-application-t633.onrender.com",
      ".onrender.com"
    ]
  },
})