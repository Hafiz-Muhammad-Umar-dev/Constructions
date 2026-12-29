'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Select } from '@cm/ui';
import { Alert, LoadingState, PageHeader } from './ui-states';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  getAdminReports,
  getModerationEvents,
  updateAdminReport,
  type AdminModerationEvent,
  type AdminReport,
} from '@/lib/messaging';

const STATUS_BADGE: Record<string, 'success' | 'warning' | 'default' | 'danger'> = {
  OPEN: 'warning',
  RESOLVED: 'success',
  DISMISSED: 'default',
};

const SEVERITY_BADGE: Record<string, 'success' | 'warning' | 'default' | 'danger'> = {
  LOW: 'default',
  MEDIUM: 'warning',
  HIGH: 'danger',
};

export function AdminReportsManager() {
  const t = useTranslations('admin.reports');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [reports, setReports] = useState<AdminReport[]>([]);
  const [totalReports, setTotalReports] = useState(0);
  const [events, setEvents] = useState<AdminModerationEvent[]>([]);
  const [totalEvents, setTotalEvents] = useState(0);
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
    Promise.all([
      getAdminReports(token, { status: statusFilter || undefined, pageSize: 50 }),
      getModerationEvents(token, { pageSize: 50 }),
    ])
      .then(([reportData, eventData]) => {
        if (cancelled) return;
        setReports(reportData.items);
        setTotalReports(reportData.total);
        setEvents(eventData.items);
        setTotalEvents(eventData.total);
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

  const statusLabels: Record<string, string> = {
    OPEN: t('statusOpen'),
    RESOLVED: t('statusResolved'),
    DISMISSED: t('statusDismissed'),
  };

  async function review(report: AdminReport, status: 'RESOLVED' | 'DISMISSED'): Promise<void> {
    if (!token) return;
    const note = window.prompt(t('notePrompt')) ?? '';
    setBusyId(report.id);
    setError(null);
    try {
      await updateAdminReport(token, report.id, {
        status,
        resolutionNote: note.trim() || null,
      });
      const refreshed = await getAdminReports(token, {
        status: statusFilter || undefined,
        pageSize: 50,
      });
      setReports(refreshed.items);
      setTotalReports(refreshed.total);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusyId(null);
    }
  }

  if (!tokenLoaded || loading) {
    return <LoadingState label={t('loading')} />;
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-sm text-ink-muted">
          <p>{t('signInRequired')}</p>
          <Link href="/sign-in" className="font-medium text-brand-700 hover:underline">
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t('title')} description={t('subtitle')} />

      {error ? <Alert variant="error">{error}</Alert> : null}

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">
            {t('reportsTitle')} ({totalReports})
          </h2>
          <div className="w-48 space-y-1">
            <label htmlFor="report-status-filter" className="text-xs text-ink-muted">
              {t('filterLabel')}
            </label>
            <Select
              id="report-status-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="">{t('allStatuses')}</option>
              <option value="OPEN">{t('statusOpen')}</option>
              <option value="RESOLVED">{t('statusResolved')}</option>
              <option value="DISMISSED">{t('statusDismissed')}</option>
            </Select>
          </div>
        </div>

        {reports.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-ink-muted">{t('reportsEmpty')}</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => (
              <Card key={report.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardTitle>
                      {t('reasonLabel')}: {report.reason}
                    </CardTitle>
                    <Badge variant={STATUS_BADGE[report.status] ?? 'default'}>
                      {statusLabels[report.status] ?? report.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-sm text-ink">
                  <p>
                    {t('targetLabel')}: {report.targetType} · {report.targetId}
                  </p>
                  <p className="text-ink-muted">
                    {t('reporterLabel')}: {report.reporter.fullName} ({report.reporter.email})
                  </p>
                  {report.details ? (
                    <p>
                      {t('detailsLabel')}: {report.details}
                    </p>
                  ) : null}
                  <p className="text-xs text-ink-muted">{formatDateTimePKT(report.createdAt)}</p>
                  {report.resolutionNote ? (
                    <p className="rounded-md bg-sand-50 p-2 text-xs text-ink-muted">
                      {t('resolutionNoteLabel')}: {report.resolutionNote}
                    </p>
                  ) : null}
                  {report.status === 'OPEN' ? (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button
                        size="sm"
                        disabled={busyId === report.id}
                        onClick={() => void review(report, 'RESOLVED')}
                      >
                        {t('resolve')}
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === report.id}
                        onClick={() => void review(report, 'DISMISSED')}
                      >
                        {t('dismiss')}
                      </Button>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">
          {t('eventsTitle')} ({totalEvents})
        </h2>
        {events.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-ink-muted">{t('eventsEmpty')}</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <Card key={event.id}>
                <CardContent className="space-y-2 p-4 text-sm text-ink">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-ink">
                      {t('eventTypeLabel')}: {event.eventType}
                      {event.matchedPattern ? ` (${event.matchedPattern})` : ''}
                    </span>
                    <Badge variant={SEVERITY_BADGE[event.severity] ?? 'default'}>
                      {t('severityLabel')}: {event.severity}
                    </Badge>
                  </div>
                  {event.actor ? (
                    <p className="text-ink-muted">
                      {t('actorLabel')}: {event.actor.fullName} ({event.actor.email})
                    </p>
                  ) : null}
                  {event.message ? (
                    <p className="rounded-md bg-sand-50 p-2 text-xs text-ink">
                      {t('messageLabel')}: {event.message.body}
                    </p>
                  ) : null}
                  <p className="text-xs text-ink-muted">{formatDateTimePKT(event.createdAt)}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
