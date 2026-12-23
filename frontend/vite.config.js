import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Send /api calls to the backend.
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});