'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, Select, buttonVariants } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import { getMeetings, type MeetingListResponse } from '@/lib/meetings';
import { IconCalendar, IconChevronRight, IconClock } from './icons';
import { Alert, EmptyState, LoadingState, PageHeader } from './ui-states';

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
    <div className="space-y-8">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <div className="w-48 space-y-1">
            <label htmlFor="meeting-status-filter" className="text-xs font-medium text-ink-muted">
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
        }
      />

      {error ? <Alert variant="error">{error}</Alert> : null}

      {data && data.items.length === 0 ? (
        <EmptyState
          icon={<IconCalendar className="h-5 w-5" />}
          title={t('empty')}
          action={
            <Link href="/builders" className={buttonVariants({ variant: 'outline' })}>
              {t('browse')}
            </Link>
          }
        />
      ) : null}

      {data && data.items.length > 0 ? (
        <>
          <div className="space-y-3">
            {data.items.map((meeting) => {
              const counterpart =
                meeting.myRole === 'PROVIDER'
                  ? meeting.customer.fullName
                  : meeting.provider.displayName;
              return (
                <Link
                  key={meeting.id}
                  href={`${basePath}/${meeting.id}`}
                  className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <Card className="transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-brand-200 group-hover:shadow-lift">
                    <CardContent className="flex items-start gap-4 p-4 md:p-5">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100 transition-colors group-hover:bg-brand-800 group-hover:text-white">
                        <IconCalendar className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-semibold text-ink">
                            {meeting.title ?? t('untitled')}
                          </h2>
                          <Badge variant={STATUS_VARIANT[meeting.status] ?? 'default'}>
                            {tStatus(meeting.status)}
                          </Badge>
                        </div>
                        <p className="text-sm text-ink-muted">
                          {t('withLabel', { name: counterpart })}
                        </p>
                        <p className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
                          <IconClock className="h-3.5 w-3.5 text-brand-700" />
                          {meeting.scheduledStartAt && meeting.scheduledEndAt
                            ? `${formatDateTimePKT(meeting.scheduledStartAt)} – ${formatDateTimePKT(meeting.scheduledEndAt)}`
                            : meeting.scheduledStartAt
                              ? formatDateTimePKT(meeting.scheduledStartAt)
                              : t('noSchedule')}
                        </p>
                      </div>
                      <IconChevronRight className="mt-1 h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700 rtl:rotate-180" />
                    </CardContent>
                  </Card>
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
