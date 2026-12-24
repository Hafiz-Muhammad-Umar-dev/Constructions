'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useSession } from './session-provider';

export function AuthNav() {
  const t = useTranslations('nav');
  const router = useRouter();
  const { user, loading, signOut } = useSession();

  if (loading) return null;

  if (!user) {
    return (
      <Link href="/sign-in" className="hover:text-emerald-700">
        {t('signIn')}
      </Link>
    );
  }

  async function handleSignOut(): Promise<void> {
    await signOut();
    router.push('/sign-in');
    router.refresh();
  }

  return (
    <span className="flex items-center gap-2">
      <span className="hidden text-xs text-slate-500 sm:inline">
        {user.profile?.fullName ?? user.email}
      </span>
      <button type="button" className="hover:text-emerald-700" onClick={() => void handleSignOut()}>
        {t('signOut')}
      </button>
    </span>
  );
}
