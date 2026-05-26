import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { ProtectedRoute } from './ProtectedRoute';
import { authReducer } from '@support/store';

function renderWithAuth(isAuthenticated: boolean) {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: {
      auth: {
        user: isAuthenticated
          ? {
              id: '1',
              email: 'a@test.com',
              name: 'Agent',
              role: 'agent',
              status: 'active',
              tenantId: 't1',
              timezone: 'UTC',
              language: 'en',
              teamIds: [],
              isOnline: false,
              mfaEnabled: false,
              emailVerified: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          : null,
        accessToken: isAuthenticated ? 'token' : null,
        refreshToken: null,
        tenantId: isAuthenticated ? 't1' : null,
        tenantSlug: isAuthenticated ? 'acme' : null,
        role: isAuthenticated ? 'agent' : null,
        sessionExpiresAt: null,
        isAuthenticated,
        isLoading: false,
        mfaPending: false,
        mfaEmail: null,
      },
    },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter>
        <ProtectedRoute>
          <div>Protected content</div>
        </ProtectedRoute>
      </MemoryRouter>
    </Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('renders children when authenticated', () => {
    renderWithAuth(true);
    expect(screen.getByText('Protected content')).toBeDefined();
  });

  it('redirects when not authenticated', () => {
    renderWithAuth(false);
    expect(screen.queryByText('Protected content')).toBeNull();
  });
});
