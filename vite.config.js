import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Relative asset paths mean the build works under any repository name,
// so nothing here needs changing when the site moves.
export default defineConfig({
  base: './',
  plugins: [react()],
})
