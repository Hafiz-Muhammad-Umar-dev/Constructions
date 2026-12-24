import type { UserRole } from './roles';

export const ACCESS_ROLES = ['GUEST', 'CUSTOMER', 'BUILDER', 'ADMIN'] as const;
export type AccessRole = (typeof ACCESS_ROLES)[number];

export function isAccessRole(value: unknown): value is AccessRole {
  return typeof value === 'string' && (ACCESS_ROLES as readonly string[]).includes(value);
}

/** Highest-privilege role for navigation and redirects. */
export function getPrimaryAccessRole(roles: readonly string[]): AccessRole {
  if (roles.includes('ADMIN')) return 'ADMIN';
  if (roles.includes('BUILDER')) return 'BUILDER';
  if (roles.includes('CUSTOMER')) return 'CUSTOMER';
  return 'GUEST';
}

export function hasAnyRole(roles: readonly string[], allowed: readonly UserRole[]): boolean {
  return allowed.some((role) => roles.includes(role));
}

export function homePathForRoles(roles: readonly string[]): string {
  const primary = getPrimaryAccessRole(roles);
  if (primary === 'ADMIN') return '/admin/reports';
  if (primary === 'BUILDER') return '/builder/profile';
  if (primary === 'CUSTOMER') return '/dashboard';
  return '/';
}
