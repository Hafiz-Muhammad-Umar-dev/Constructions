import { describe, expect, it } from 'vitest';
import { getPrimaryAccessRole, hasAnyRole, homePathForRoles, isAccessRole } from './access';

describe('access helpers', () => {
  it('resolves the primary role by privilege order', () => {
    expect(getPrimaryAccessRole([])).toBe('GUEST');
    expect(getPrimaryAccessRole(['CUSTOMER'])).toBe('CUSTOMER');
    expect(getPrimaryAccessRole(['CUSTOMER', 'BUILDER'])).toBe('BUILDER');
    expect(getPrimaryAccessRole(['BUILDER', 'ADMIN'])).toBe('ADMIN');
    expect(getPrimaryAccessRole(['UNKNOWN'])).toBe('GUEST');
  });

  it('checks role membership', () => {
    expect(hasAnyRole(['CUSTOMER'], ['CUSTOMER', 'BUILDER'])).toBe(true);
    expect(hasAnyRole(['BUILDER'], ['CUSTOMER'])).toBe(false);
    expect(hasAnyRole([], ['ADMIN'])).toBe(false);
  });

  it('maps roles to home paths', () => {
    expect(homePathForRoles([])).toBe('/');
    expect(homePathForRoles(['CUSTOMER'])).toBe('/dashboard');
    expect(homePathForRoles(['BUILDER'])).toBe('/builder/profile');
    expect(homePathForRoles(['ADMIN'])).toBe('/admin/reports');
  });

  it('recognizes access role strings', () => {
    expect(isAccessRole('GUEST')).toBe(true);
    expect(isAccessRole('ADMIN')).toBe(true);
    expect(isAccessRole('SUPERADMIN')).toBe(false);
  });
});
