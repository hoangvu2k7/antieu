import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE_PATH || '/',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const path = id.replace(/\\/g, '/');
          if (!path.includes('/node_modules/')) return;
          if (/\/(react|react-dom|scheduler)\//.test(path)) return 'react';
          if (path.includes('/recharts/')) return 'charts';
          if (path.includes('/lucide-react/')) return 'icons';
          return 'vendor';
        },
      },
    },
  },
});
