import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Keep CSS minification enabled and split stable vendor libraries into cacheable chunks.
    cssMinify: 'esbuild',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('/node_modules/')) return;
          if (id.includes('/@supabase/')) return 'vendor-supabase';
          if (id.includes('/lucide-react/')) return 'vendor-icons';
          if (
            id.includes('/react/') ||
            id.includes('/react-dom/') ||
            id.includes('/scheduler/')
          ) return 'vendor-react';
        },
      },
    },
  },
  preview: {
    allowedHosts: [
      'hamo-store.com',
      'www.hamo-store.com',
      'hamo-store-web.onrender.com',
    ],
  },
});
