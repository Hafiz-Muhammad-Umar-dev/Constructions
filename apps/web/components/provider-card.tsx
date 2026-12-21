'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Card, CardContent, CardHeader, CardTitle } from '@cm/ui';
import type { ProviderSummary } from '@/lib/marketplace';
import { RatingStars, VerificationBadge } from './verification-badge';

function locationLabel(provider: ProviderSummary): string | null {
  const location = provider.location;
  if (!location) return null;
  return location.area ? `${location.city} — ${location.area}` : location.city;
}

export function ProviderCard({ provider }: { provider: ProviderSummary }) {
  const t = useTranslations('marketplace.card');
  const location = locationLabel(provider);
  const rating = provider.rating.average;

  return (
    <Card className="flex h-full flex-col">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle>
              <Link href={`/builders/${provider.id}`} className="hover:text-emerald-700">
                {provider.displayName}
              </Link>
            </CardTitle>
            <p className="mt-1 text-sm text-slate-500">{provider.organization.name}</p>
          </div>
          <VerificationBadge status={provider.verificationStatus} />
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        {provider.headline ? <p className="text-sm text-slate-700">{provider.headline}</p> : null}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
          {rating === null ? (
            <span>{t('noReviews')}</span>
          ) : (
            <span className="flex items-center gap-1">
              <RatingStars rating={rating} />
              <span className="text-xs text-slate-500">
                {rating.toFixed(1)} · {t('reviews', { count: provider.rating.count })}
              </span>
            </span>
          )}
          {location ? <span>{location}</span> : null}
        </div>
        {provider.specialties.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {provider.specialties.map((specialty) => (
              <Badge key={specialty.id} variant="info">
                {specialty.name}
              </Badge>
            ))}
          </div>
        ) : null}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500">
          <span className="flex flex-wrap gap-x-3 gap-y-1">
            {provider.yearsOfExperience !== null ? (
              <span>{t('years', { years: provider.yearsOfExperience })}</span>
            ) : null}
            <span>{t('projects', { count: provider.publishedProjectsCount })}</span>
          </span>
          <Link
            href={`/builders/${provider.id}`}
            className="font-medium text-emerald-700 hover:underline"
          >
            {t('viewProfile')}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
