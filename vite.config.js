import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'unsafe-none',
    },
  },
  resolve: {

    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components/modals': path.resolve(__dirname, './src/features/campus/components'),
      '@components': path.resolve(__dirname, './src/components'),
      '@features/feedback': path.resolve(__dirname, './src/pages/feedback'),
      '@features/engagement': path.resolve(__dirname, './src/pages/engagement'),
      '@features/csv-validation': path.resolve(__dirname, './src/pages/csv-validation'),
      '@features': path.resolve(__dirname, './src/features'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@store/campus': path.resolve(__dirname, './src/store'),
      '@store/auth': path.resolve(__dirname, './src/store'),
      '@store': path.resolve(__dirname, './src/store'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@shared/services': path.resolve(__dirname, './src/utils'),
      '@shared/utils': path.resolve(__dirname, './src/utils'),
      '@shared/types': path.resolve(__dirname, './src/types'),
      '@shared': path.resolve(__dirname, './src/shared'),
      '@data': path.resolve(__dirname, './src/data'),
      '@assets': path.resolve(__dirname, './src/assets')
    }
  },
  build: {
    chunkSizeWarningLimit: 1600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            return id.toString().split('node_modules/')[1].split('/')[0].toString();
          }
        }
      }
    }
  }
})
