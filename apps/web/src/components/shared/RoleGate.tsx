'use client';

import type { ReactNode } from 'react';

import type { Permission } from '@/lib/auth/permissions';
import { hasPermission } from '@/lib/auth/permissions';
import type { Role } from '@/types/role';

type RoleGateProps = {
  role: Role;
  permission: Permission;
  children: ReactNode;
  fallback?: ReactNode;
};

export function RoleGate({
  role,
  permission,
  children,
  fallback = null,
}: RoleGateProps) {
  return hasPermission(role, permission) ? <>{children}</> : <>{fallback}</>;
}
