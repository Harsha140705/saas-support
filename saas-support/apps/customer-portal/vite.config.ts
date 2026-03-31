import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import federation from '@originjs/vite-plugin-federation';

export default defineConfig({
  plugins: [
    react(),
    federation({
      name: 'customer-portal',
      filename: 'remoteEntry.js',
      exposes: {
        './CustomerApp': './src/CustomerPortalApp.tsx',
      },
      shared: ['react', 'react-dom', 'react-router-dom', '@saas/store'],
    }),
  ],
  server: {
    port: 3006,
  },
  build: {
    modulePreload: false,
    target: 'esnext',
    minify: false,
    cssCodeSplit: false,
  },
});
