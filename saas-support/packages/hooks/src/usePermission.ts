import { useCallback } from 'react';

import { useAuth } from './useAuth';
import type { UserRole } from '@support/types';

/**
 * Role permission hierarchy — higher index has more permissions.
 */
const ROLE_HIERARCHY: UserRole[] = [
  'customer' as UserRole,
  'agent' as UserRole,
  'supervisor' as UserRole,
  'admin' as UserRole,
  'super_admin' as UserRole,
];

function roleLevel(role: UserRole): number {
  return ROLE_HIERARCHY.indexOf(role);
}

export interface UsePermissionReturn {
  hasRole: (requiredRole: UserRole) => boolean;
  hasAnyRole: (roles: UserRole[]) => boolean;
  hasMinRole: (minimumRole: UserRole) => boolean;
  canManageTickets: boolean;
  canManageUsers: boolean;
  canViewAnalytics: boolean;
  canManageAdmin: boolean;
  canAssignTickets: boolean;
  canViewInternalNotes: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isSupervisor: boolean;
  isAgent: boolean;
  isCustomer: boolean;
}

/**
 * usePermission — role-based access control hook.
 * Computes permissions from the current user's role in the Redux store.
 */
export function usePermission(): UsePermissionReturn {
  const { role } = useAuth();

  const hasRole = useCallback(
    (requiredRole: UserRole): boolean => {
      return role === requiredRole;
    },
    [role],
  );

  const hasAnyRole = useCallback(
    (roles: UserRole[]): boolean => {
      return role !== null && roles.includes(role);
    },
    [role],
  );

  const hasMinRole = useCallback(
    (minimumRole: UserRole): boolean => {
      if (!role) {
        return false;
      }
      return roleLevel(role) >= roleLevel(minimumRole);
    },
    [role],
  );

  const agentOrAbove = hasMinRole('agent' as UserRole);
  const supervisorOrAbove = hasMinRole('supervisor' as UserRole);
  const adminOrAbove = hasMinRole('admin' as UserRole);

  return {
    hasRole,
    hasAnyRole,
    hasMinRole,
    canManageTickets: agentOrAbove,
    canManageUsers: adminOrAbove,
    canViewAnalytics: supervisorOrAbove,
    canManageAdmin: adminOrAbove,
    canAssignTickets: agentOrAbove,
    canViewInternalNotes: agentOrAbove,
    isSuperAdmin: role === ('super_admin' as UserRole),
    isAdmin: role === ('admin' as UserRole),
    isSupervisor: role === ('supervisor' as UserRole),
    isAgent: role === ('agent' as UserRole),
    isCustomer: role === ('customer' as UserRole),
  };
}
