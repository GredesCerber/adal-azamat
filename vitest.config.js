import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@shared': '/src/shared',
      '@components': '/src/components',
      '@ui': '/src/shared/ui',
      '@features': '/src/features',
    }
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.js'],
    globals: true,
    globalTeardown: './scripts/cleanup-tmp.mjs',
    coverage: {
      enabled: false,
    }
  }
})
