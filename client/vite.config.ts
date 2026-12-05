/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // VITE_API_URL is the new name; REACT_APP_API_URL (Create React App era) is still read
  // so an existing Vercel project keeps working until the variable is renamed.
  envPrefix: ['VITE_', 'REACT_APP_'],
  server: {
    port: Number(process.env.PORT) || 3000,
    strictPort: true
  },
  preview: {
    port: Number(process.env.PORT) || 3000,
    strictPort: true
  },
  build: {
    outDir: 'dist',
    sourcemap: true
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    restoreMocks: true
  }
});
