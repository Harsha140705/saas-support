import { createSlice } from '@reduxjs/toolkit';

import type { PayloadAction } from '@reduxjs/toolkit';
import type { Toast } from '@support/ui';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UiState {
  theme: ThemeMode;
  resolvedTheme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  toasts: Toast[];
  commandPaletteOpen: boolean;
  globalSearchQuery: string;
}

const initialState: UiState = {
  theme: 'system',
  resolvedTheme: 'light',
  sidebarCollapsed: false,
  toasts: [],
  commandPaletteOpen: false,
  globalSearchQuery: '',
};

let toastIdCounter = 0;

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<ThemeMode>) => {
      state.theme = action.payload;
    },
    setResolvedTheme: (state, action: PayloadAction<'light' | 'dark'>) => {
      state.resolvedTheme = action.payload;
    },
    toggleSidebar: (state) => {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    setSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.sidebarCollapsed = action.payload;
    },
    addToast: (state, action: PayloadAction<Omit<Toast, 'id'>>) => {
      const id = `toast-${++toastIdCounter}-${Date.now()}`;
      state.toasts.push({ ...action.payload, id });
    },
    removeToast: (state, action: PayloadAction<string>) => {
      state.toasts = state.toasts.filter((t) => t.id !== action.payload);
    },
    clearToasts: (state) => {
      state.toasts = [];
    },
    openCommandPalette: (state) => {
      state.commandPaletteOpen = true;
    },
    closeCommandPalette: (state) => {
      state.commandPaletteOpen = false;
    },
    toggleCommandPalette: (state) => {
      state.commandPaletteOpen = !state.commandPaletteOpen;
    },
    setGlobalSearch: (state, action: PayloadAction<string>) => {
      state.globalSearchQuery = action.payload;
    },
  },
});

export const {
  setTheme,
  setResolvedTheme,
  toggleSidebar,
  setSidebarCollapsed,
  addToast,
  removeToast,
  clearToasts,
  openCommandPalette,
  closeCommandPalette,
  toggleCommandPalette,
  setGlobalSearch,
} = uiSlice.actions;

export const uiReducer = uiSlice.reducer;
