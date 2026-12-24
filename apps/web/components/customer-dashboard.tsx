'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@cm/ui';
import { useSession } from './session-provider';

export function CustomerDashboard() {
  const t = useTranslations('dashboard');
  const tNav = useTranslations('nav');
  const { user } = useSession();
  const name = user?.profile?.fullName ?? user?.email ?? '';

  const cards = [
    { href: '/saved', title: tNav('saved'), body: t('savedBody') },
    { href: '/messages', title: tNav('messages'), body: t('messagesBody') },
    { href: '/meetings', title: tNav('meetings'), body: t('meetingsBody') },
    { href: '/payments', title: tNav('payments'), body: t('paymentsBody') },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('welcome', { name })}</p>
      </div>
      <p className="text-sm text-slate-600">{t('subtitle')}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((card) => (
          <Link key={card.href} href={card.href} className="block h-full">
            <Card className="h-full transition hover:border-emerald-300">
              <CardHeader>
                <CardTitle>{card.title}</CardTitle>
                <CardDescription>{card.body}</CardDescription>
              </CardHeader>
              <CardContent className="text-sm font-medium text-emerald-700">
                {t('open')}
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
