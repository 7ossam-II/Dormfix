import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// The dev server talks to the Express API through a proxy, so the browser
// only ever sees one origin (http://localhost:5173) and no CORS setup is needed.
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