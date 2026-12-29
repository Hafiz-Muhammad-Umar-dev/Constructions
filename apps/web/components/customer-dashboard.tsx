'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonVariants, Card, CardContent } from '@cm/ui';
import {
  IconArrowRight,
  IconBookmark,
  IconCalendar,
  IconCreditCard,
  IconMessage,
  IconSearch,
} from './icons';
import { PageHeader } from './ui-states';
import { useSession } from './session-provider';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${(parts[0] ?? '').charAt(0)}${(parts[parts.length - 1] ?? '').charAt(0)}`.toUpperCase();
}

export function CustomerDashboard() {
  const t = useTranslations('dashboard');
  const tNav = useTranslations('nav');
  const { user } = useSession();
  const name = user?.profile?.fullName ?? user?.email ?? '';

  const cards = [
    { href: '/saved', icon: IconBookmark, title: tNav('saved'), body: t('savedBody') },
    { href: '/messages', icon: IconMessage, title: tNav('messages'), body: t('messagesBody') },
    { href: '/meetings', icon: IconCalendar, title: tNav('meetings'), body: t('meetingsBody') },
    { href: '/payments', icon: IconCreditCard, title: tNav('payments'), body: t('paymentsBody') },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title={t('title')} description={t('subtitle')} />

      <Card className="overflow-hidden">
        <CardContent className="flex flex-wrap items-center justify-between gap-5 p-6 md:p-7">
          <div className="flex min-w-0 items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-sm font-bold text-brand-800 ring-1 ring-inset ring-brand-200">
              {initials(name)}
            </span>
            <div className="min-w-0">
              <p className="font-display text-2xl leading-tight text-ink">
                {t('welcome', { name })}
              </p>
            </div>
          </div>
          <Link href="/builders" className={buttonVariants()}>
            <IconSearch className="h-4 w-4" />
            {tNav('discover')}
          </Link>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
          {t('quickLinksTitle')}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="group block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <Card className="h-full transition-all duration-300 group-hover:-translate-y-1 group-hover:border-brand-200 group-hover:shadow-lift">
                  <CardContent className="flex h-full flex-col p-5">
                    <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100 transition-colors group-hover:bg-brand-800 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-ink">{card.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{card.body}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                      {t('open')}
                      <IconArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
