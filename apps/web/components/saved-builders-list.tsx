'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, Card, CardContent, buttonVariants } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  getSavedBuilders,
  removeSavedBuilder,
  type SavedBuildersResponse,
} from '@/lib/marketplace';
import { IconBookmark, IconTrash } from './icons';
import { ProviderCard } from './provider-card';
import { Alert, EmptyState, LoadingState, PageHeader } from './ui-states';

export function SavedBuildersList() {
  const t = useTranslations('marketplace.saved');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [data, setData] = useState<SavedBuildersResponse | null>(null);
  const [page, setPage] = useState(1);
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
    getSavedBuilders(token, { page })
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : t('loadError'));
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, tokenLoaded, page]);

  async function remove(providerProfileId: string): Promise<void> {
    if (!token) return;
    if (!window.confirm(t('removeConfirm'))) return;
    setBusyId(providerProfileId);
    setError(null);
    try {
      await removeSavedBuilder(token, providerProfileId);
      const refreshed = await getSavedBuilders(token, { page });
      setData(refreshed);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusyId(null);
    }
  }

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
        <EmptyState
          icon={<IconBookmark className="h-5 w-5" />}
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((item) => (
              <div key={item.provider.id} className="flex flex-col">
                <ProviderCard provider={item.provider} />
                <div className="mt-2 flex items-center justify-between gap-2 px-1 text-xs text-ink-muted">
                  <span>{t('savedOn', { date: formatDateTimePKT(item.savedAt) })}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700"
                    disabled={busyId === item.provider.id}
                    onClick={() => void remove(item.provider.id)}
                  >
                    <IconTrash className="h-3.5 w-3.5" />
                    {t('remove')}
                  </Button>
                </div>
              </div>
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
