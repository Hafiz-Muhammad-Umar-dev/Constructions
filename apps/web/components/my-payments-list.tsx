'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT, formatPKR } from '@/lib/format';
import { getMyPaymentTransactions, type PaymentTransactionListResponse } from '@/lib/payments';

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
    return <p className="text-sm text-slate-500">{t('loading')}</p>;
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-sm text-slate-600">
          <p>{t('signInRequired')}</p>
          <Link href="/sign-in" className="font-medium text-emerald-700 hover:underline">
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {data && data.items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-600">{t('empty')}</CardContent>
        </Card>
      ) : null}

      {data && data.items.length > 0 ? (
        <>
          <div className="space-y-3">
            {data.items.map((transaction) => (
              <Card key={transaction.id}>
                <CardContent className="space-y-2 p-4 text-sm text-slate-700">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-base font-semibold text-slate-900">
                      {formatAmount(transaction.amount, transaction.currency)}
                    </span>
                    <Badge variant={STATUS_VARIANT[transaction.status] ?? 'default'}>
                      {tStatus(transaction.status)}
                    </Badge>
                  </div>
                  {transaction.policy ? (
                    <p className="text-slate-600">
                      {t('policyLabel')}: {transaction.policy.name}
                    </p>
                  ) : null}
                  {transaction.meeting ? (
                    <p className="text-slate-600">
                      {t('meetingLabel')}: {transaction.meeting.title ?? transaction.meeting.id}
                    </p>
                  ) : null}
                  {transaction.refundedAmount > 0 ? (
                    <p className="text-xs text-slate-500">
                      {t('refundedLabel')}:{' '}
                      {formatAmount(transaction.refundedAmount, transaction.currency)}
                    </p>
                  ) : null}
                  <p className="text-xs text-slate-500">
                    {t('createdLabel')}: {formatDateTimePKT(transaction.createdAt)}
                  </p>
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
              <span className="text-slate-600">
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
