'use client';

import { useTranslations } from 'next-intl';
import { Badge, type BadgeVariant } from '@cm/ui';

const VARIANTS: Record<string, BadgeVariant> = {
  VERIFIED: 'success',
  PENDING: 'warning',
  REJECTED: 'danger',
  UNVERIFIED: 'default',
};

export function VerificationBadge({ status }: { status: string }) {
  const t = useTranslations('marketplace.verification');
  const labels: Record<string, string> = {
    VERIFIED: t('verified'),
    PENDING: t('pending'),
    REJECTED: t('rejected'),
    UNVERIFIED: t('unverified'),
  };
  const key = status in labels ? status : 'UNVERIFIED';

  return <Badge variant={VARIANTS[key] ?? 'default'}>{labels[key]}</Badge>;
}

export function RatingStars({ rating }: { rating: number }) {
  const rounded = Math.max(0, Math.min(5, Math.round(rating)));
  return (
    <span className="text-amber-500" aria-label={`${rating} out of 5`}>
      {'★'.repeat(rounded)}
      {'☆'.repeat(5 - rounded)}
    </span>
  );
}
