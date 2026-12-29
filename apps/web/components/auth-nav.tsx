'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, buttonVariants, cn } from '@cm/ui';
import { IconLogOut } from './icons';
import { useSession } from './session-provider';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${(parts[0] ?? '').charAt(0)}${(parts[parts.length - 1] ?? '').charAt(0)}`.toUpperCase();
}

export function AuthNav({ variant = 'desktop' }: { variant?: 'desktop' | 'mobile' }) {
  const t = useTranslations('nav');
  const router = useRouter();
  const { user, loading, signOut } = useSession();

  if (loading) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'block animate-pulse rounded-xl bg-sand-200',
          variant === 'mobile' ? 'h-11 w-full' : 'h-10 w-24',
        )}
      />
    );
  }

  if (!user) {
    return (
      <Link
        href="/sign-in"
        className={cn(
          buttonVariants({ variant: 'outline', size: 'sm' }),
          variant === 'mobile' && 'w-full',
        )}
      >
        {t('signIn')}
      </Link>
    );
  }

  async function handleSignOut(): Promise<void> {
    await signOut();
    router.push('/sign-in');
    router.refresh();
  }

  const displayName = user.profile?.fullName ?? user.email;

  if (variant === 'mobile') {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-100 text-sm font-bold text-brand-800">
            {initials(displayName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
            <p className="truncate text-xs text-ink-muted">{user.email}</p>
          </div>
        </div>
        <Button variant="outline" className="w-full" onClick={() => void handleSignOut()}>
          <IconLogOut className="h-4 w-4" />
          {t('signOut')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="hidden items-center gap-2 rounded-full border border-sand-200 bg-white py-1 pl-1 pr-3 xl:inline-flex">
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
          {initials(displayName)}
        </span>
        <span className="max-w-[150px] truncate text-xs font-semibold text-ink">{displayName}</span>
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => void handleSignOut()}
        aria-label={t('signOut')}
        title={t('signOut')}
      >
        <IconLogOut className="h-4 w-4" />
        <span className="hidden lg:inline">{t('signOut')}</span>
      </Button>
    </div>
  );
}
