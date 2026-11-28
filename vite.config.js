import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  envPrefix: 'VITE_',
  build: {
    sourcemap: false,
    minify: 'oxc',
    cssMinify: 'lightningcss',
    reportCompressedSize: true,
  },
});