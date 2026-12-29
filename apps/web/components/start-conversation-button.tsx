'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { startConversation } from '@/lib/messaging';
import { useSession } from './session-provider';

export function StartConversationButton({ providerProfileId }: { providerProfileId: string }) {
  const t = useTranslations('messaging.start');
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start(): Promise<void> {
    const token = getStoredToken();
    if (!token) {
      router.push('/sign-in');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const conversation = await startConversation(token, providerProfileId);
      router.push(`/messages/${conversation.id}`);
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
      <Button variant="outline" className="w-full" disabled={busy} onClick={() => void start()}>
        {busy ? t('working') : t('button')}
      </Button>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
