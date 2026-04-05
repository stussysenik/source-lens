import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { sourceLens } from '@source-lens/vite-plugin'

export default defineConfig({
  plugins: [
    react(),
    sourceLens({ editor: 'zed' }),
  ],
})
