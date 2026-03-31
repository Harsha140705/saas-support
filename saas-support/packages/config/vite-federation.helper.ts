/**
 * Vite Federation Helper
 * Provides shared singleton dependency lists to ensure consistent
 * module federation configuration across host and remotes.
 */

export type SharedDependencyConfig = {
  singleton: boolean;
  requiredVersion: string;
  eager?: boolean;
};

export type SharedDependencies = Record<string, SharedDependencyConfig>;

/**
 * Core shared singletons — must have exactly one instance across all MFEs.
 * These are the packages that break if duplicated (React, Redux, Router etc.)
 */
export const CORE_SHARED_DEPS: SharedDependencies = {
  react: {
    singleton: true,
    requiredVersion: '^18.2.0',
    eager: true,
  },
  'react-dom': {
    singleton: true,
    requiredVersion: '^18.2.0',
    eager: true,
  },
  'react-router-dom': {
    singleton: true,
    requiredVersion: '^6.22.3',
    eager: false,
  },
  '@reduxjs/toolkit': {
    singleton: true,
    requiredVersion: '^2.2.1',
    eager: false,
  },
  'react-redux': {
    singleton: true,
    requiredVersion: '^9.1.0',
    eager: false,
  },
};

/**
 * UI / styling shared deps — singleton to dedup Tailwind & class conflicts.
 */
export const UI_SHARED_DEPS: SharedDependencies = {
  '@headlessui/react': {
    singleton: true,
    requiredVersion: '^2.0.0',
    eager: false,
  },
  '@heroicons/react': {
    singleton: true,
    requiredVersion: '^2.1.1',
    eager: false,
  },
  'framer-motion': {
    singleton: true,
    requiredVersion: '^11.0.24',
    eager: false,
  },
};

/**
 * Internal @support/* packages — always singletons to share store, types, utils.
 */
export const SUPPORT_PACKAGE_DEPS: SharedDependencies = {
  '@support/store': {
    singleton: true,
    requiredVersion: '*',
    eager: false,
  },
  '@support/types': {
    singleton: true,
    requiredVersion: '*',
    eager: false,
  },
  '@support/utils': {
    singleton: true,
    requiredVersion: '*',
    eager: false,
  },
  '@support/ui': {
    singleton: true,
    requiredVersion: '*',
    eager: false,
  },
  '@support/hooks': {
    singleton: true,
    requiredVersion: '*',
    eager: false,
  },
};

/**
 * All shared dependencies combined — use this in vite.config.ts remotes/host.
 */
export const ALL_SHARED_DEPS: SharedDependencies = {
  ...CORE_SHARED_DEPS,
  ...UI_SHARED_DEPS,
  ...SUPPORT_PACKAGE_DEPS,
};

/**
 * Helper to build federation-ready `shared` config object for vite-plugin-federation.
 * Pass extra deps specific to the app that should be shared (but aren't singletons globally).
 */
export function buildFederationShared(
  extraDeps?: SharedDependencies,
): SharedDependencies {
  return {
    ...ALL_SHARED_DEPS,
    ...extraDeps,
  };
}

/**
 * Remote app registry — single source of truth for all remote URLs.
 * Consumed by the shell host's federation config.
 */
export type RemoteConfig = {
  name: string;
  entry: string;
  path: string;
};

export const REMOTE_APPS: Record<string, RemoteConfig> = {
  tickets: {
    name: 'tickets',
    entry: 'http://localhost:3001/assets/remoteEntry.js',
    path: '/tickets',
  },
  dashboard: {
    name: 'dashboard',
    entry: 'http://localhost:3002/assets/remoteEntry.js',
    path: '/dashboard',
  },
  notifications: {
    name: 'notifications',
    entry: 'http://localhost:3003/assets/remoteEntry.js',
    path: '/notifications',
  },
  analytics: {
    name: 'analytics',
    entry: 'http://localhost:3004/assets/remoteEntry.js',
    path: '/analytics',
  },
  admin: {
    name: 'admin',
    entry: 'http://localhost:3005/assets/remoteEntry.js',
    path: '/admin',
  },
};

/**
 * Build the remotes object for vite-plugin-federation host config.
 * In production, replace localhost URLs with env vars.
 */
export function buildFederationRemotes(
  overrides?: Partial<Record<keyof typeof REMOTE_APPS, string>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(REMOTE_APPS).map(([key, config]) => [
      config.name,
      overrides?.[key] ?? config.entry,
    ]),
  );
}
