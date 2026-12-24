'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { hasAnyRole, homePathForRoles, type UserRole } from '@cm/shared';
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
    return <p className="py-12 text-center text-sm text-slate-500">{t('checking')}</p>;
  }

  if (!user) {
    return <p className="py-12 text-center text-sm text-slate-500">{t('redirecting')}</p>;
  }

  if (!hasAnyRole(user.roles, allowedRoles)) {
    return <p className="py-12 text-center text-sm text-slate-500">{t('redirecting')}</p>;
  }

  return <>{children}</>;
}
