'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@cm/ui';
import {
  IconBookmark,
  IconBriefcase,
  IconCalendar,
  IconCreditCard,
  IconDashboard,
  IconFlag,
  IconMessage,
  IconSettings,
  IconShieldCheck,
  IconUser,
} from './icons';

export type WorkspaceIcon =
  | 'dashboard'
  | 'saved'
  | 'messages'
  | 'meetings'
  | 'payments'
  | 'profile'
  | 'portfolio'
  | 'verification'
  | 'reports'
  | 'settings';

const ICONS: Record<WorkspaceIcon, typeof IconDashboard> = {
  dashboard: IconDashboard,
  saved: IconBookmark,
  messages: IconMessage,
  meetings: IconCalendar,
  payments: IconCreditCard,
  profile: IconUser,
  portfolio: IconBriefcase,
  verification: IconShieldCheck,
  reports: IconFlag,
  settings: IconSettings,
};

export function WorkspaceNav({
  label,
  links,
}: {
  label: string;
  links: { href: string; label: string; icon: WorkspaceIcon }[];
}) {
  const pathname = usePathname();

  return (
    <div className="mb-8 space-y-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
        {label}
      </p>
      <nav
        aria-label={label}
        className="-mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-sand-200 bg-white/70 p-1.5 shadow-sm"
      >
        {links.map((link) => {
          const Icon = ICONS[link.icon];
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500',
                active
                  ? 'bg-brand-800 text-white shadow-sm'
                  : 'text-ink-muted hover:bg-sand-100 hover:text-ink',
              )}
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
