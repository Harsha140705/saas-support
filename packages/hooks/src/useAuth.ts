import { useSelector } from 'react-redux';

import type { RootState } from '@support/store';
import type { User, UserRole } from '@support/types';

export interface UseAuthReturn {
  user: User | null;
  tenantId: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  sessionExpiresAt: string | null;
}

/**
 * Provides the current authenticated user, tenant context, and role.
 * Reads from the Redux authSlice — state is populated by AuthProvider.
 */
export function useAuth(): UseAuthReturn {
  const user = useSelector((state: RootState) => state.auth.user);
  const tenantId = useSelector((state: RootState) => state.auth.tenantId);
  const role = useSelector((state: RootState) => state.auth.role);
  const isLoading = useSelector((state: RootState) => state.auth.isLoading);
  const sessionExpiresAt = useSelector((state: RootState) => state.auth.sessionExpiresAt);

  return {
    user,
    tenantId,
    role,
    isAuthenticated: Boolean(user && tenantId),
    isLoading,
    sessionExpiresAt,
  };
}
