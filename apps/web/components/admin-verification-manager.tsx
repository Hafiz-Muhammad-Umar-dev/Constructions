'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, Select } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  getAdminVerifications,
  reviewVerification,
  type VerificationCaseItem,
} from '@/lib/verification';
import { VerificationBadge } from './verification-badge';

const CASE_STATUS_VARIANT: Record<string, 'warning' | 'success' | 'danger'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

export function AdminVerificationManager() {
  const t = useTranslations('verification.admin');
  const tCaseStatus = useTranslations('verification.caseStatus');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [items, setItems] = useState<VerificationCaseItem[]>([]);
  const [total, setTotal] = useState(0);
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
    getAdminVerifications(token, { status: statusFilter || undefined, pageSize: 100 })
      .then((result) => {
        if (cancelled) return;
        setItems(result.items);
        setTotal(result.total);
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

  async function review(caseId: string, decision: 'APPROVED' | 'REJECTED'): Promise<void> {
    if (!token) return;
    const note = window.prompt(t('notePrompt')) ?? '';
    setBusyId(caseId);
    setError(null);
    try {
      await reviewVerification(token, caseId, {
        decision,
        reviewerNote: note.trim() || null,
      });
      const result = await getAdminVerifications(token, {
        status: statusFilter || undefined,
        pageSize: 100,
      });
      setItems(result.items);
      setTotal(result.total);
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
        <div className="w-48 space-y-1">
          <label htmlFor="verification-status-filter" className="text-xs text-slate-500">
            {t('filterLabel')}
          </label>
          <Select
            id="verification-status-filter"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">{t('allStatuses')}</option>
            <option value="PENDING">{tCaseStatus('PENDING')}</option>
            <option value="APPROVED">{tCaseStatus('APPROVED')}</option>
            <option value="REJECTED">{tCaseStatus('REJECTED')}</option>
          </Select>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <p className="text-sm text-slate-600">{total}</p>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-600">{t('empty')}</CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="space-y-2 p-4 text-sm text-slate-700">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900">{item.organization.name}</p>
                    <p className="text-xs text-slate-500">
                      {t('providerLabel')}:{' '}
                      {item.providerProfile?.displayName ?? item.providerName ?? '—'}
                      {item.providerProfile ? (
                        <>
                          {' '}
                          · <VerificationBadge status={item.providerProfile.verificationStatus} />
                        </>
                      ) : null}
                    </p>
                  </div>
                  <Badge variant={CASE_STATUS_VARIANT[item.status] ?? 'default'}>
                    {tCaseStatus(item.status)}
                  </Badge>
                </div>
                <p className="text-xs text-slate-600">
                  {t('submittedByLabel')}: {item.submittedBy.fullName} ({item.submittedBy.email})
                </p>
                {item.providerReference ? (
                  <p>
                    {t('referenceLabel')}: {item.providerReference}
                  </p>
                ) : null}
                <p className="text-xs text-slate-500">
                  {t('submittedAtLabel')}: {formatDateTimePKT(item.submittedAt)}
                  {item.reviewedAt
                    ? ` · ${t('reviewedAtLabel')}: ${formatDateTimePKT(item.reviewedAt)}`
                    : ''}
                </p>
                {item.reviewerNote ? (
                  <p className="rounded-md bg-slate-50 p-2 text-xs text-slate-600">
                    {t('noteLabel')}: {item.reviewerNote}
                  </p>
                ) : null}
                {item.status === 'PENDING' ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      size="sm"
                      disabled={busyId === item.id}
                      onClick={() => void review(item.id, 'APPROVED')}
                    >
                      {t('approve')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === item.id}
                      onClick={() => void review(item.id, 'REJECTED')}
                    >
                      {t('reject')}
                    </Button>
                  </div>
                ) : null}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
