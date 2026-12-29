'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, buttonVariants } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT, formatPKR } from '@/lib/format';
import { getMyPaymentTransactions, type PaymentTransactionListResponse } from '@/lib/payments';
import { IconCreditCard } from './icons';
import { Alert, EmptyState, LoadingState, PageHeader } from './ui-states';

const STATUS_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  PENDING: 'warning',
  REQUIRES_ACTION: 'info',
  SUCCEEDED: 'success',
  FAILED: 'danger',
  PARTIALLY_REFUNDED: 'warning',
  REFUNDED: 'default',
};

function formatAmount(amount: number, currency: string): string {
  return currency === 'PKR' ? formatPKR(amount) : `${amount} ${currency}`;
}

export function MyPaymentsList() {
  const t = useTranslations('payments.list');
  const tStatus = useTranslations('payments.status');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [data, setData] = useState<PaymentTransactionListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setToken(getStoredToken());
    setTokenLoaded(true);
  }, []);

  useEffect(() => {
    if (!tokenLoaded) return;
    if (!token) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getMyPaymentTransactions(token, { page, pageSize: 20 })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('loadError'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, tokenLoaded, page]);

  if (!tokenLoaded || loading) {
    return (
      <div className="space-y-8">
        <PageHeader title={t('title')} description={t('subtitle')} />
        <LoadingState label={t('loading')} />
      </div>
    );
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-sm text-ink-muted">
          <p>{t('signInRequired')}</p>
          <Link href="/sign-in" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-8">
      <PageHeader title={t('title')} description={t('subtitle')} />

      {error ? <Alert variant="error">{error}</Alert> : null}

      {data && data.items.length === 0 ? (
        <EmptyState icon={<IconCreditCard className="h-5 w-5" />} title={t('empty')} />
      ) : null}

      {data && data.items.length > 0 ? (
        <>
          <div className="space-y-3">
            {data.items.map((transaction) => (
              <Card key={transaction.id}>
                <CardContent className="flex flex-col gap-4 p-5 md:flex-row md:items-start md:gap-5">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
                    <IconCreditCard className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-display text-2xl leading-none text-ink">
                        {formatAmount(transaction.amount, transaction.currency)}
                      </span>
                      <Badge variant={STATUS_VARIANT[transaction.status] ?? 'default'}>
                        {tStatus(transaction.status)}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-ink-muted">
                      {transaction.policy ? (
                        <span>
                          {t('policyLabel')}:{' '}
                          <strong className="font-medium text-ink">
                            {transaction.policy.name}
                          </strong>
                        </span>
                      ) : null}
                      {transaction.meeting ? (
                        <span>
                          {t('meetingLabel')}:{' '}
                          <strong className="font-medium text-ink">
                            {transaction.meeting.title ?? transaction.meeting.id}
                          </strong>
                        </span>
                      ) : null}
                    </div>
                    {transaction.refundedAmount > 0 ? (
                      <p className="text-xs text-ink-muted">
                        {t('refundedLabel')}:{' '}
                        {formatAmount(transaction.refundedAmount, transaction.currency)}
                      </p>
                    ) : null}
                    <p className="text-xs text-ink-muted">
                      {t('createdLabel')}: {formatDateTimePKT(transaction.createdAt)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {totalPages > 1 ? (
            <nav className="flex items-center justify-between gap-3 pt-2 text-sm">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                {t('previous')}
              </Button>
              <span className="font-medium text-ink-muted">
                {page} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              >
                {t('next')}
              </Button>
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
