'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, Card, CardContent } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  getSavedBuilders,
  removeSavedBuilder,
  type SavedBuildersResponse,
} from '@/lib/marketplace';
import { ProviderCard } from './provider-card';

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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {data.items.map((item) => (
              <div key={item.provider.id} className="space-y-2">
                <ProviderCard provider={item.provider} />
                <div className="flex items-center justify-between gap-2 px-1 text-xs text-slate-500">
                  <span>{t('savedOn', { date: formatDateTimePKT(item.savedAt) })}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busyId === item.provider.id}
                    onClick={() => void remove(item.provider.id)}
                  >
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
