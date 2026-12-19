/**
 * Serialises a user record into the safe public shape. Never exposes passwordHash.
 */
export function serializeUser(user: {
  id: string;
  email: string;
  status: string;
  emailVerifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  roles: Array<{ role: string }>;
  profile?: {
    fullName: string;
    phone: string | null;
    avatarUrl: string | null;
    locale: string;
    timezone: string;
  } | null;
}) {
  return {
    id: user.id,
    email: user.email,
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    roles: user.roles.map((r) => r.role),
    profile: user.profile ?? null,
  };
}
