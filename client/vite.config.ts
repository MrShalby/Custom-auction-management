import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = {
  '/api': { target: 'http://localhost:5000', changeOrigin: false },
  '/socket.io': { target: 'http://localhost:5000', ws: true }
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy
  },
  preview: { proxy }
});
