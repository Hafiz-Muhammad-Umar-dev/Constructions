'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, Select } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT, formatPKR } from '@/lib/format';
import {
  getAdminPaymentTransactions,
  refundAdminPaymentTransaction,
  type PaymentTransactionListResponse,
} from '@/lib/payments';

const STATUS_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  PENDING: 'warning',
  REQUIRES_ACTION: 'info',
  SUCCEEDED: 'success',
  FAILED: 'danger',
  PARTIALLY_REFUNDED: 'warning',
  REFUNDED: 'default',
};

const STATUS_KEYS = [
  'PENDING',
  'REQUIRES_ACTION',
  'SUCCEEDED',
  'FAILED',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
] as const;

function formatAmount(amount: number, currency: string): string {
  return currency === 'PKR' ? formatPKR(amount) : `${amount} ${currency}`;
}

export function AdminPaymentsManager() {
  const t = useTranslations('admin.payments');
  const tStatus = useTranslations('payments.status');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [data, setData] = useState<PaymentTransactionListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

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
    getAdminPaymentTransactions(token, {
      status: statusFilter || undefined,
      pageSize: 100,
    })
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
  }, [token, tokenLoaded, statusFilter]);

  async function refund(transactionId: string): Promise<void> {
    if (!token) return;
    const amountInput = window.prompt(t('refundPrompt'));
    if (amountInput === null) return;
    let amount: number | undefined;
    const trimmedAmount = amountInput.trim();
    if (trimmedAmount !== '') {
      const parsed = Number(trimmedAmount);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        setError(t('invalidRefundAmount'));
        return;
      }
      amount = parsed;
    }
    const reason = window.prompt(t('refundReasonPrompt')) ?? '';
    setBusyId(transactionId);
    setError(null);
    try {
      await refundAdminPaymentTransaction(token, transactionId, {
        amount,
        reason: reason.trim() || null,
      });
      const result = await getAdminPaymentTransactions(token, {
        status: statusFilter || undefined,
        pageSize: 100,
      });
      setData(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusyId(null);
    }
  }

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
        </div>
        <div className="w-52 space-y-1">
          <label htmlFor="payment-status-filter" className="text-xs text-slate-500">
            {t('filterLabel')}
          </label>
          <Select
            id="payment-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">{t('allStatuses')}</option>
            {STATUS_KEYS.map((status) => (
              <option key={status} value={status}>
                {tStatus(status)}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {data && data.items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-600">{t('empty')}</CardContent>
        </Card>
      ) : null}

      {data && data.items.length > 0 ? (
        <div className="space-y-3">
          {data.items.map((transaction) => {
            const refundable =
              transaction.status === 'SUCCEEDED' || transaction.status === 'PARTIALLY_REFUNDED';
            return (
              <Card key={transaction.id}>
                <CardContent className="space-y-2 p-4 text-sm text-slate-700">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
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
                    </div>
                    {refundable ? (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === transaction.id}
                        onClick={() => void refund(transaction.id)}
                      >
                        {t('refund')}
                      </Button>
                    ) : null}
                  </div>
                  {transaction.meeting ? (
                    <p className="text-slate-600">
                      {t('meetingLabel')}: {transaction.meeting.title ?? transaction.meeting.id}
                    </p>
                  ) : null}
                  <p className="text-xs text-slate-600">
                    {t('userLabel')}: {transaction.userId ?? '—'}
                  </p>
                  <p className="text-xs text-slate-500">
                    {t('gatewayLabel')}: {transaction.gateway} · {t('referenceLabel')}:{' '}
                    {transaction.gatewayReference ?? '—'}
                  </p>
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
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
