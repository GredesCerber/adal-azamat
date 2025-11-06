import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import viteCompression from 'vite-plugin-compression'
import { visualizer } from 'rollup-plugin-visualizer'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const isAnalyze = process.env.ANALYZE === 'true'
  return {
    plugins: [
      react(),
      // Precompress assets for better production performance
      viteCompression({ algorithm: 'brotliCompress' }),
      viteCompression({ algorithm: 'gzip' }),
      // Enable bundle analyzer when ANALYZE=true
      isAnalyze && visualizer({ open: true, filename: 'dist/stats.html' }),
    ].filter(Boolean),
    build: {
      target: 'es2019',
      sourcemap: false,
      cssMinify: true,
      modulePreload: { polyfill: false },
      esbuild: {
        drop: ['console', 'debugger'],
        legalComments: 'none',
      },
      rollupOptions: {
        output: {
          // Deterministic hashed filenames for caching
          chunkFileNames: 'assets/js/[name]-[hash].js',
            entryFileNames: 'assets/js/[name]-[hash].js',
            assetFileNames: ({ name }) => {
              if (/\.css$/i.test(name ?? '')) return 'assets/css/[name]-[hash][extname]'
              if (/\.(png|jpe?g|gif|svg|webp|ico)$/i.test(name ?? '')) return 'assets/img/[name]-[hash][extname]'
              if (/\.(woff2?|ttf|otf|eot)$/i.test(name ?? '')) return 'assets/fonts/[name]-[hash][extname]'
              return 'assets/[name]-[hash][extname]'
            },
            manualChunks(id) {
              // Guard against undefined id
              if (!id) return
              if (id.includes('node_modules')) {
                if (id.includes('react-router')) return 'vendor-router'
                if (id.includes('react')) return 'vendor-react'
                return 'vendor'
              }
            },
          },
        },
      // Smaller modern bundles while keeping compatibility with most browsers
      minify: 'esbuild',
      // Inline small assets to reduce requests
      assetsInlineLimit: 4096,
    },
    server: {
      // Slightly faster HMR for local dev; do not force open a browser tab
      open: false,
      host: true,
      port: Number(process.env.VITE_PORT) || 5210,
      headers: {
        'Cache-Control': 'public, max-age=600, must-revalidate',
      },
      proxy: {
        '/api': {
          target: process.env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:4510',
          changeOrigin: true,
        },
      },
    },
    preview: {
      open: false,
    },
    resolve: {
      alias: {
        '@shared': '/src/shared',
        // Legacy direct components (will later reduce usage)
        '@components': '/src/components',
        '@ui': '/src/shared/ui',
        '@features': '/src/features',
      }
    },
  }
})
