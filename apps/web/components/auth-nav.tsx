'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { ApiError, apiFetch } from '@/lib/api';
import { clearStoredToken, fetchCurrentUser, getStoredToken, type SessionUser } from '@/lib/auth';

export function AuthNav() {
  const t = useTranslations('nav');
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    const token = getStoredToken();
    if (!token) return;
    let cancelled = false;
    void fetchCurrentUser(token).then((current) => {
      if (!cancelled) setUser(current);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  async function signOut(): Promise<void> {
    const token = getStoredToken();
    if (token) {
      try {
        await apiFetch('/auth/logout', { method: 'POST', token });
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
      }
    }
    clearStoredToken();
    setUser(null);
    router.refresh();
  }

  if (!user) {
    return (
      <Link href="/sign-in" className="hover:text-emerald-700">
        {t('signIn')}
      </Link>
    );
  }

  return (
    <span className="flex items-center gap-2">
      <span className="hidden text-xs text-slate-500 sm:inline">
        {user.profile?.fullName ?? user.email}
      </span>
      <button type="button" className="hover:text-emerald-700" onClick={() => void signOut()}>
        {t('signOut')}
      </button>
    </span>
  );
}
