import { createSlice } from '@reduxjs/toolkit';

import type { PayloadAction } from '@reduxjs/toolkit';
import type { User, UserRole } from '@support/types';

export interface AuthState {
  user: User | null;
  tenantId: string | null;
  tenantSlug: string | null;
  role: UserRole | null;
  accessToken: string | null;
  refreshToken: string | null;
  sessionExpiresAt: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  mfaPending: boolean;
  mfaEmail: string | null;
}

const initialState: AuthState = {
  user: null,
  tenantId: null,
  tenantSlug: null,
  role: null,
  accessToken: null,
  refreshToken: null,
  sessionExpiresAt: null,
  isAuthenticated: false,
  isLoading: true,
  mfaPending: false,
  mfaEmail: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials: (
      state,
      action: PayloadAction<{
        user: User;
        tenantId: string;
        tenantSlug: string;
        accessToken: string;
        refreshToken: string;
        sessionExpiresAt: string;
      }>,
    ) => {
      const { user, tenantId, tenantSlug, accessToken, refreshToken, sessionExpiresAt } =
        action.payload;
      state.user = user;
      state.tenantId = tenantId;
      state.tenantSlug = tenantSlug;
      state.role = user.role;
      state.accessToken = accessToken;
      state.refreshToken = refreshToken;
      state.sessionExpiresAt = sessionExpiresAt;
      state.isAuthenticated = true;
      state.isLoading = false;
      state.mfaPending = false;
      state.mfaEmail = null;
    },
    updateUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
    updateAccessToken: (
      state,
      action: PayloadAction<{ accessToken: string; sessionExpiresAt: string }>,
    ) => {
      state.accessToken = action.payload.accessToken;
      state.sessionExpiresAt = action.payload.sessionExpiresAt;
    },
    setMfaPending: (state, action: PayloadAction<{ email: string }>) => {
      state.mfaPending = true;
      state.mfaEmail = action.payload.email;
      state.isLoading = false;
    },
    clearMfaPending: (state) => {
      state.mfaPending = false;
      state.mfaEmail = null;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    logout: () => {
      // Return initial state to reset everything
      return { ...initialState, isAuthenticated: false, isLoading: false };
    },
  },
});

export const {
  setCredentials,
  updateUser,
  updateAccessToken,
  setMfaPending,
  clearMfaPending,
  setLoading,
  logout,
} = authSlice.actions;

export const authReducer = authSlice.reducer;
