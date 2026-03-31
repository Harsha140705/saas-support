import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import federation from '@originjs/vite-plugin-federation';
import path from 'path';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [
      react(),
      federation({
        name: 'shell',
        // The shell is the HOST — it does not expose anything itself
        remotes: {
          // MFE remotes — in dev each runs on its own port
          tickets:      env.VITE_MFE_TICKETS_URL      ?? 'http://localhost:3001/assets/remoteEntry.js',
          dashboard:    env.VITE_MFE_DASHBOARD_URL    ?? 'http://localhost:3002/assets/remoteEntry.js',
          notifications: env.VITE_MFE_NOTIFICATIONS_URL ?? 'http://localhost:3003/assets/remoteEntry.js',
          analytics:    env.VITE_MFE_ANALYTICS_URL    ?? 'http://localhost:3004/assets/remoteEntry.js',
          admin:        env.VITE_MFE_ADMIN_URL         ?? 'http://localhost:3005/assets/remoteEntry.js',
          customerPortal: env.VITE_MFE_CUSTOMER_PORTAL_URL ?? 'http://localhost:3006/assets/remoteEntry.js',
        },
        shared: {
          react:          { singleton: true, requiredVersion: '^18.2.0' },
          'react-dom':    { singleton: true, requiredVersion: '^18.2.0' },
          'react-router-dom': { singleton: true, requiredVersion: '^6.23.0' },
          'react-redux':  { singleton: true, requiredVersion: '^9.1.0' },
          '@reduxjs/toolkit': { singleton: true, requiredVersion: '^2.2.1' },
          '@support/store': { singleton: true },
          '@support/types': { singleton: true },
          '@support/ui':    { singleton: true },
          '@support/hooks': { singleton: true },
          '@support/utils': { singleton: true },
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
        '@support/config': path.resolve(__dirname, '../../packages/config'),
        '@support/types':  path.resolve(__dirname, '../../packages/types'),
        '@support/utils':  path.resolve(__dirname, '../../packages/utils'),
        '@support/ui':     path.resolve(__dirname, '../../packages/ui'),
        '@support/hooks':  path.resolve(__dirname, '../../packages/hooks'),
        '@support/store':  path.resolve(__dirname, '../../packages/store'),
      },
    },
    build: {
      target: 'esnext',
      minify: true,
      cssCodeSplit: false,
      rollupOptions: {
        output: {
          format: 'esm',
        },
      },
    },
    server: {
      port: 3000,
      cors: true,
      proxy: {
        '/api': {
          target: env.VITE_API_URL ?? 'http://localhost:8000',
          changeOrigin: true,
        },
        '/ws': {
          target: env.VITE_WS_URL ?? 'ws://localhost:8000',
          ws: true,
          changeOrigin: true,
        },
      },
    },
  };
});
