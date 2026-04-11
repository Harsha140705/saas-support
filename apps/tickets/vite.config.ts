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
        name: 'tickets',
        filename: 'remoteEntry.js',
        // Expose the root Tickets app component to the shell
        exposes: {
          './TicketsApp': './src/TicketsApp.tsx',
        },
        shared: {
          react:              { singleton: true, requiredVersion: '^18.2.0' },
          'react-dom':        { singleton: true, requiredVersion: '^18.2.0' },
          'react-router-dom': { singleton: true, requiredVersion: '^6.23.0' },
          'react-redux':      { singleton: true, requiredVersion: '^9.1.0' },
          '@reduxjs/toolkit': { singleton: true, requiredVersion: '^2.2.1' },
          '@support/store':   { singleton: true },
          '@support/types':   { singleton: true },
          '@support/ui':      { singleton: true },
          '@support/hooks':   { singleton: true },
          '@support/utils':   { singleton: true },
        } as any,
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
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
      rollupOptions: { output: { format: 'esm' } },
    },
    server: {
      port: 3001,
      cors: true,
      proxy: {
        '/api': {
          target: env.VITE_API_URL ?? 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
  };
});
