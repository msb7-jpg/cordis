import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'

// https://vitejs.dev/config/
export default defineConfig({
  base: './',
  plugins: [
    react({
      babel: {
        plugins: [['module:@preact/signals-react-transform']],
      },
    }),
  ],
  server: {
    port: 5174,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@cordis/core': path.resolve(__dirname, '../../packages/core/src/index.ts'),
      '@slices': path.resolve(__dirname, '../../slices'),
      '@ui': path.resolve(__dirname, '../ui/src'),
    },
  },
})
