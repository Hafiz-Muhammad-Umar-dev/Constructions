'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@cm/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { useSession } from './session-provider';

export function SaveBuilderButton({ providerProfileId }: { providerProfileId: string }) {
  const t = useTranslations('marketplace.save');
  const { user, loading: sessionLoading } = useSession();
  const [token, setToken] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredToken();
    setToken(stored);
    if (!stored) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    apiFetch<{ saved: boolean }>(`/saved-builders/${providerProfileId}`, { token: stored })
      .then((result) => {
        if (!cancelled) setSaved(result.saved);
      })
      .catch(() => {
        /* ignore initial check failure */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [providerProfileId]);

  async function toggle(): Promise<void> {
    if (!token) {
      setError(t('signInRequired'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      if (saved) {
        await apiFetch(`/saved-builders/${providerProfileId}`, { method: 'DELETE', token });
        setSaved(false);
      } else {
        await apiFetch('/saved-builders', {
          method: 'POST',
          token,
          body: JSON.stringify({ providerProfileId }),
        });
        setSaved(true);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading) return null;
  if (user && !user.roles.includes('CUSTOMER')) return null;

  return (
    <div className="w-full space-y-1">
      <Button
        variant={saved ? 'outline' : 'default'}
        className="w-full"
        disabled={loading || busy}
        onClick={() => void toggle()}
      >
        {saved ? t('saved') : t('save')}
      </Button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
