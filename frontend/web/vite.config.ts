import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const api = process.env.FINSPECT_API_URL ?? 'http://127.0.0.1:8080'

export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': api } },
  preview: { proxy: { '/api': api } },
})
