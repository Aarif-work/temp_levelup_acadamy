import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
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
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './vitest.setup.js',
    exclude: ['**/node_modules/**', '**/e2e/**'],
  },
});
