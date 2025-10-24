import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // allows external access
    port: 5173, // optional, can be any port
    allowedHosts: [
      '90c925f4e6f1.ngrok-free.app' // 👈 Add your ngrok domain here
    ]
  },
})
