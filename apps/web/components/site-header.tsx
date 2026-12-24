'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { getPrimaryAccessRole } from '@cm/shared';
import { AuthNav } from './auth-nav';
import { useSession } from './session-provider';

interface NavLink {
  href: string;
  label: string;
}

export function SiteHeader() {
  const t = useTranslations('nav');
  const { user, loading } = useSession();

  const role = loading ? null : getPrimaryAccessRole(user?.roles ?? []);
  let roleLinks: NavLink[] = [];

  if (role === 'CUSTOMER') {
    roleLinks = [
      { href: '/dashboard', label: t('dashboard') },
      { href: '/saved', label: t('saved') },
      { href: '/messages', label: t('messages') },
      { href: '/meetings', label: t('meetings') },
      { href: '/payments', label: t('payments') },
    ];
  } else if (role === 'BUILDER') {
    roleLinks = [
      { href: '/builder/profile', label: t('profile') },
      { href: '/builder/portfolio', label: t('portfolio') },
      { href: '/builder/messages', label: t('messages') },
      { href: '/builder/verification', label: t('verification') },
      { href: '/builder/meetings', label: t('meetings') },
    ];
  } else if (role === 'ADMIN') {
    roleLinks = [{ href: '/admin/reports', label: t('admin') }];
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-emerald-800">
          BuildPK
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
          <Link href="/builders" className="hover:text-emerald-700">
            {t('discover')}
          </Link>
          {roleLinks.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-emerald-700">
              {link.label}
            </Link>
          ))}
          <AuthNav />
        </nav>
      </div>
    </header>
  );
}
