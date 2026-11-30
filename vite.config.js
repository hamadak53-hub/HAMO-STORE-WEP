import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  preview: {
    allowedHosts: [
      'hamo-store.com',
      'www.hamo-store.com',
      'hamo-store-web.onrender.com',
    ],
  },
});
