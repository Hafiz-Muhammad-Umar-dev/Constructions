'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, Select } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import { getMeetings, type MeetingListResponse } from '@/lib/meetings';

const STATUS_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger' | 'info'> = {
  REQUESTED: 'warning',
  ACCEPTED: 'info',
  PAYMENT_PENDING: 'warning',
  CONFIRMED: 'success',
  LIVE: 'success',
  COMPLETED: 'default',
  CANCELLED: 'default',
  EXPIRED: 'default',
  REJECTED: 'danger',
  NO_SHOW: 'danger',
};

export function MeetingsList({ basePath }: { basePath: string }) {
  const t = useTranslations('meetings.list');
  const tStatus = useTranslations('meetings.status');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [data, setData] = useState<MeetingListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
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
    getMeetings(token, { status: statusFilter || undefined, page })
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
  }, [token, tokenLoaded, page, statusFilter]);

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
  const statusKeys = [
    'REQUESTED',
    'ACCEPTED',
    'PAYMENT_PENDING',
    'CONFIRMED',
    'LIVE',
    'COMPLETED',
    'CANCELLED',
    'EXPIRED',
    'REJECTED',
    'NO_SHOW',
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
        </div>
        <div className="w-48 space-y-1">
          <label htmlFor="meeting-status-filter" className="text-xs text-slate-500">
            {t('filterLabel')}
          </label>
          <Select
            id="meeting-status-filter"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
          >
            <option value="">{t('allStatuses')}</option>
            {statusKeys.map((status) => (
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
          <CardContent className="space-y-3 p-6 text-sm text-slate-600">
            <p>{t('empty')}</p>
            <Link href="/builders" className="font-medium text-emerald-700 hover:underline">
              {t('browse')}
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {data && data.items.length > 0 ? (
        <>
          <div className="space-y-2">
            {data.items.map((meeting) => {
              const counterpart =
                meeting.myRole === 'PROVIDER'
                  ? meeting.customer.fullName
                  : meeting.provider.displayName;
              return (
                <Link
                  key={meeting.id}
                  href={`${basePath}/${meeting.id}`}
                  className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold text-slate-900">
                          {meeting.title ?? t('untitled')}
                        </h2>
                        <Badge variant={STATUS_VARIANT[meeting.status] ?? 'default'}>
                          {tStatus(meeting.status)}
                        </Badge>
                      </div>
                      <p className="text-sm text-slate-600">
                        {t('withLabel', { name: counterpart })}
                      </p>
                      <p className="text-xs text-slate-500">
                        {meeting.scheduledStartAt && meeting.scheduledEndAt
                          ? `${formatDateTimePKT(meeting.scheduledStartAt)} – ${formatDateTimePKT(meeting.scheduledEndAt)}`
                          : meeting.scheduledStartAt
                            ? formatDateTimePKT(meeting.scheduledStartAt)
                            : t('noSchedule')}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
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
