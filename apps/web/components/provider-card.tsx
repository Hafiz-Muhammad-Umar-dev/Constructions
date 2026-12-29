'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@cm/ui';
import type { ProviderSummary } from '@/lib/marketplace';
import { IconArrowRight, IconMapPin } from './icons';
import { RatingStars, VerificationBadge } from './verification-badge';

function locationLabel(provider: ProviderSummary): string | null {
  const location = provider.location;
  if (!location) return null;
  return location.area ? `${location.city} — ${location.area}` : location.city;
}

function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'B';
  if (words.length === 1) return (words[0] ?? '').slice(0, 2).toUpperCase();
  return `${(words[0] ?? '').charAt(0)}${(words[1] ?? '').charAt(0)}`.toUpperCase();
}

export function ProviderCard({ provider }: { provider: ProviderSummary }) {
  const t = useTranslations('marketplace.card');
  const location = locationLabel(provider);
  const rating = provider.rating.average;

  return (
    <Card className="group relative flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift">
      <div className="flex h-1.5 w-full" aria-hidden="true">
        <span className="h-1.5 flex-1 bg-brand-800" />
        <span className="h-1.5 w-12 bg-amber-400" />
      </div>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <Link
              href={`/builders/${provider.id}`}
              className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 font-display text-lg font-semibold text-brand-800 ring-1 ring-inset ring-brand-100 transition-colors group-hover:bg-brand-800 group-hover:text-white"
              aria-hidden="true"
              tabIndex={-1}
            >
              {monogram(provider.displayName)}
            </Link>
            <div className="min-w-0">
              <CardTitle className="text-[1.05rem] leading-snug">
                <Link
                  href={`/builders/${provider.id}`}
                  className="transition-colors hover:text-brand-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {provider.displayName}
                </Link>
              </CardTitle>
              {provider.organization.name !== provider.displayName ? (
                <p className="mt-1 truncate text-xs font-medium text-ink-muted">
                  {provider.organization.name}
                </p>
              ) : null}
            </div>
          </div>
          <VerificationBadge status={provider.verificationStatus} />
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3.5">
        {provider.headline ? (
          <p className="line-clamp-2 text-sm leading-relaxed text-ink-muted">{provider.headline}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-ink-muted">
          {rating === null ? (
            <span>{t('noReviews')}</span>
          ) : (
            <span className="flex items-center gap-1.5">
              <RatingStars rating={rating} />
              <span>
                {rating.toFixed(1)} · {t('reviews', { count: provider.rating.count })}
              </span>
            </span>
          )}
          {location ? (
            <span className="inline-flex items-center gap-1">
              <IconMapPin className="h-3.5 w-3.5 text-brand-700" />
              {location}
            </span>
          ) : null}
        </div>

        {provider.specialties.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {provider.specialties.slice(0, 4).map((specialty) => (
              <Badge key={specialty.id} variant="info">
                {specialty.name}
              </Badge>
            ))}
            {provider.specialties.length > 4 ? (
              <Badge variant="default">+{provider.specialties.length - 4}</Badge>
            ) : null}
          </div>
        ) : null}

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-sand-100 pt-4 text-xs text-ink-muted">
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {provider.yearsOfExperience !== null ? (
              <span>{t('years', { years: provider.yearsOfExperience })}</span>
            ) : null}
            <span>{t('projects', { count: provider.publishedProjectsCount })}</span>
          </span>
          <Link
            href={`/builders/${provider.id}`}
            className="inline-flex items-center gap-1 font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {t('viewProfile')}
            <IconArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
