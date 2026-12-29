'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { hasAnyRole, homePathForRoles, type UserRole } from '@cm/shared';
import { LoadingState } from './ui-states';
import { useSession } from './session-provider';

export function RoleGate({
  allowedRoles,
  children,
}: {
  allowedRoles: readonly UserRole[];
  children: ReactNode;
}) {
  const { user, loading } = useSession();
  const router = useRouter();
  const t = useTranslations('access');
  const allowedKey = allowedRoles.join(',');

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace('/sign-in');
      return;
    }
    if (!hasAnyRole(user.roles, allowedRoles)) {
      router.replace(homePathForRoles(user.roles));
    }
  }, [loading, user, router, allowedKey]);

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-4">
        <LoadingState label={t('checking')} />
      </div>
    );
  }

  if (!user || !hasAnyRole(user.roles, allowedRoles)) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-3xl items-center justify-center px-4">
        <LoadingState label={t('redirecting')} />
      </div>
    );
  }

  return <>{children}</>;
}
