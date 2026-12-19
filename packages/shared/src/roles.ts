export const USER_ROLES = ['CUSTOMER', 'BUILDER', 'ADMIN'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}

export const ORGANIZATION_MEMBER_ROLES = ['OWNER', 'ADMIN', 'MEMBER'] as const;
export type OrganizationMemberRole = (typeof ORGANIZATION_MEMBER_ROLES)[number];

export function isOrganizationMemberRole(value: unknown): value is OrganizationMemberRole {
  return (
    typeof value === 'string' && (ORGANIZATION_MEMBER_ROLES as readonly string[]).includes(value)
  );
}

/** Roles that a self-service signup may request. ADMIN is never self-assigned. */
export const SELF_SIGNUP_ROLES = ['CUSTOMER', 'BUILDER'] as const;
export type SelfSignupRole = (typeof SELF_SIGNUP_ROLES)[number];
