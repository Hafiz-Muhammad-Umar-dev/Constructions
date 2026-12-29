'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { cn } from '@cm/ui';
import { getPrimaryAccessRole } from '@cm/shared';
import { AuthNav } from './auth-nav';
import { BrandMark } from './brand-mark';
import {
  IconBriefcase,
  IconDashboard,
  IconMenu,
  IconSearch,
  IconShieldCheck,
  IconX,
} from './icons';
import { useSession } from './session-provider';

function HeaderLink({
  href,
  active,
  icon,
  children,
  onClick,
}: {
  href: string;
  active: boolean;
  icon: ReactNode;
  children: ReactNode;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
        active ? 'bg-brand-50 text-brand-800' : 'text-ink-muted hover:bg-sand-100 hover:text-ink',
      )}
    >
      {icon}
      {children}
    </Link>
  );
}

export function SiteHeader() {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const { user, loading } = useSession();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const role = loading ? 'GUEST' : getPrimaryAccessRole(user?.roles ?? []);
  const workspace =
    role === 'ADMIN'
      ? {
          href: '/admin/reports',
          label: t('adminConsole'),
          icon: <IconShieldCheck className="h-4 w-4" />,
        }
      : role === 'BUILDER'
        ? {
            href: '/builder/profile',
            label: t('builderWorkspace'),
            icon: <IconBriefcase className="h-4 w-4" />,
          }
        : role === 'CUSTOMER'
          ? {
              href: '/dashboard',
              label: t('dashboard'),
              icon: <IconDashboard className="h-4 w-4" />,
            }
          : null;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-sand-200/80 bg-sand-50/90 backdrop-blur-md">
      <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-4 px-4 md:px-6 lg:px-8">
        <BrandMark />

        <nav className="hidden items-center gap-1 md:flex" aria-label={t('primaryNav')}>
          <HeaderLink
            href="/builders"
            active={isActive('/builders')}
            icon={<IconSearch className="h-4 w-4" />}
          >
            {t('discover')}
          </HeaderLink>
          {workspace ? (
            <HeaderLink
              href={workspace.href}
              active={isActive(workspace.href)}
              icon={workspace.icon}
            >
              {workspace.label}
            </HeaderLink>
          ) : null}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <AuthNav />
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-sand-200 bg-white text-ink shadow-sm transition-colors hover:bg-sand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? t('closeMenu') : t('openMenu')}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? <IconX className="h-5 w-5" /> : <IconMenu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <div
          id="mobile-nav"
          className="border-t border-sand-200 bg-sand-50/95 px-4 py-4 shadow-lg md:hidden"
        >
          <nav className="flex flex-col gap-1" aria-label={t('primaryNav')}>
            <HeaderLink
              href="/builders"
              active={isActive('/builders')}
              icon={<IconSearch className="h-4 w-4" />}
              onClick={() => setOpen(false)}
            >
              {t('discover')}
            </HeaderLink>
            {workspace ? (
              <HeaderLink
                href={workspace.href}
                active={isActive(workspace.href)}
                icon={workspace.icon}
                onClick={() => setOpen(false)}
              >
                {workspace.label}
              </HeaderLink>
            ) : null}
          </nav>
          <div className="mt-4 border-t border-sand-200 pt-4">
            <AuthNav variant="mobile" />
          </div>
        </div>
      ) : null}
    </header>
  );
}
