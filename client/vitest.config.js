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
    pool: process.env.VITEST_POOL || 'forks',
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.js'],
    globals: true,
    globalTeardown: '../scripts/cleanup-tmp.mjs',
    poolOptions: {
      threads: {
        minThreads: 1,
  maxThreads: Number(process.env.VITEST_MAX_THREADS || 1),
      },
    },
    testTimeout: 90000,
    hookTimeout: 90000,
    coverage: {
      enabled: false,
    }
  }
})
