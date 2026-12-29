'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
} from '@cm/ui';
import { Alert, LoadingState, PageHeader } from './ui-states';
import { ApiError, apiFetch } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import type { ProviderMine } from '@/lib/marketplace';
import {
  getMyVerifications,
  submitVerification,
  type VerificationCaseItem,
} from '@/lib/verification';
import { VerificationBadge } from './verification-badge';

const CASE_STATUS_VARIANT: Record<string, 'warning' | 'success' | 'danger'> = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
};

export function VerificationPanel() {
  const t = useTranslations('verification.builder');
  const tCaseStatus = useTranslations('verification.caseStatus');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<ProviderMine[]>([]);
  const [cases, setCases] = useState<VerificationCaseItem[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedId, setSelectedId] = useState('');
  const [providerName, setProviderName] = useState('');
  const [providerReference, setProviderReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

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
      apiFetch<ProviderMine[]>('/providers/me', { token }),
      getMyVerifications(token, { pageSize: 50 }),
    ])
      .then(([profileRows, caseData]) => {
        if (cancelled) return;
        setProfiles(profileRows);
        setCases(caseData.items);
        setTotal(caseData.total);
        const first = profileRows[0];
        if (first) {
          setSelectedId(first.id);
          setProviderName(first.organization.name);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('error'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, tokenLoaded]);

  async function refreshData(activeToken: string): Promise<void> {
    const [profileRows, caseData] = await Promise.all([
      apiFetch<ProviderMine[]>('/providers/me', { token: activeToken }),
      getMyVerifications(activeToken, { pageSize: 50 }),
    ]);
    setProfiles(profileRows);
    setCases(caseData.items);
    setTotal(caseData.total);
  }

  function selectProfile(id: string): void {
    setSelectedId(id);
    const profile = profiles.find((item) => item.id === id);
    if (profile) setProviderName(profile.organization.name);
    setError(null);
    setSuccess(null);
  }

  async function submit(): Promise<void> {
    if (!token || !selectedProfile) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await submitVerification(token, {
        providerProfileId: selectedProfile.id,
        providerName: providerName.trim() || undefined,
        providerReference: providerReference.trim() || null,
      });
      await refreshData(token);
      setProviderReference('');
      setSuccess(t('success'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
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

  if (profiles.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('noProfile')}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const selectedProfile = profiles.find((profile) => profile.id === selectedId) ?? profiles[0];
  if (!selectedProfile) return null;

  const canSubmit =
    selectedProfile.verificationStatus === 'UNVERIFIED' ||
    selectedProfile.verificationStatus === 'REJECTED';

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle>{selectedProfile.organization.name}</CardTitle>
              <CardDescription className="flex flex-wrap items-center gap-2">
                <span>{t('currentStatus')}:</span>
                <VerificationBadge status={selectedProfile.verificationStatus} />
              </CardDescription>
            </div>
            {profiles.length > 1 ? (
              <div className="w-64 space-y-1">
                <Label htmlFor="verification-profile">{t('profileLabel')}</Label>
                <Select
                  id="verification-profile"
                  value={selectedProfile.id}
                  onChange={(event) => selectProfile(event.target.value)}
                >
                  {profiles.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profile.organization.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {selectedProfile.verificationStatus === 'PENDING' ? (
            <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
              {t('pendingNotice')}
            </p>
          ) : null}
          {selectedProfile.verificationStatus === 'VERIFIED' ? (
            <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-800">
              {t('verifiedNotice')}
            </p>
          ) : null}
          {selectedProfile.verificationStatus === 'REJECTED' ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{t('rejectedNotice')}</p>
          ) : null}

          {canSubmit ? (
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                void submit();
              }}
            >
              <h2 className="text-base font-semibold text-ink">{t('submitTitle')}</h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="verification-name">{t('nameLabel')}</Label>
                  <Input
                    id="verification-name"
                    required
                    minLength={2}
                    maxLength={160}
                    placeholder={t('namePlaceholder')}
                    value={providerName}
                    onChange={(event) => setProviderName(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="verification-reference">{t('referenceLabel')}</Label>
                  <Input
                    id="verification-reference"
                    maxLength={200}
                    placeholder={t('referencePlaceholder')}
                    value={providerReference}
                    onChange={(event) => setProviderReference(event.target.value)}
                  />
                </div>
              </div>
              {error ? <Alert variant="error">{error}</Alert> : null}
              {success ? <p className="text-sm text-brand-700">{success}</p> : null}
              <Button type="submit" disabled={busy}>
                {busy ? t('submitting') : t('submit')}
              </Button>
            </form>
          ) : (
            <>
              {error ? <Alert variant="error">{error}</Alert> : null}
              {success ? <p className="text-sm text-brand-700">{success}</p> : null}
            </>
          )}
        </CardContent>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">
          {t('casesTitle')} ({total})
        </h2>
        {cases.length === 0 ? (
          <Card>
            <CardContent className="p-6 text-sm text-ink-muted">{t('casesEmpty')}</CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {cases.map((item) => (
              <Card key={item.id}>
                <CardContent className="space-y-2 p-4 text-sm text-ink">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {item.providerName ?? item.organization.name}
                    </span>
                    <Badge variant={CASE_STATUS_VARIANT[item.status] ?? 'default'}>
                      {tCaseStatus(item.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-ink-muted">{item.organization.name}</p>
                  {item.providerReference ? (
                    <p>
                      {t('referenceLabel')}: {item.providerReference}
                    </p>
                  ) : null}
                  <p className="text-xs text-ink-muted">
                    {t('submittedLabel')}: {formatDateTimePKT(item.submittedAt)}
                    {item.reviewedAt
                      ? ` · ${t('reviewedLabel')}: ${formatDateTimePKT(item.reviewedAt)}`
                      : ''}
                  </p>
                  {item.reviewerNote ? (
                    <p className="rounded-md bg-sand-50 p-2 text-xs text-ink-muted">
                      {t('noteLabel')}: {item.reviewerNote}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
