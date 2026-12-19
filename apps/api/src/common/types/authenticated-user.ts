import type { UserRole } from '@cm/shared';

export interface AuthenticatedUser {
  userId: string;
  email: string;
  roles: UserRole[];
  sessionId: string;
}
