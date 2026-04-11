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
      shared: {
        react: { singleton: true, requiredVersion: '^18.2.0' },
        'react-dom': { singleton: true, requiredVersion: '^18.2.0' },
        'react-router-dom': { singleton: true, requiredVersion: '^6.23.0' },
        'react-redux': { singleton: true, requiredVersion: '^9.1.0' },
        '@support/store': { singleton: true },
      } as any,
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
