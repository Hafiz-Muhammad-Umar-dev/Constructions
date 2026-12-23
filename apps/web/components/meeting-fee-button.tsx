'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Button } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import {
  createPaymentIntent,
  getActivePaymentPolicies,
  type PaymentPolicySummary,
} from '@/lib/payments';

export function MeetingFeeButton({ meetingId }: { meetingId: string }) {
  const t = useTranslations('payments.fee');
  const tStatus = useTranslations('payments.status');
  const [token, setToken] = useState<string | null>(null);
  const [policy, setPolicy] = useState<PaymentPolicySummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredToken();
    setToken(stored);
    if (!stored) return;
    let cancelled = false;
    getActivePaymentPolicies(stored)
      .then((policies) => {
        if (cancelled) return;
        const fixedPolicy = policies.find((item) => item.feeType === 'FIXED');
        if (fixedPolicy) setPolicy(fixedPolicy);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function pay(): Promise<void> {
    if (!token || !policy) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const transaction = await createPaymentIntent(token, {
        policyId: policy.id,
        meetingId,
      });
      setMessage(t('created', { status: tStatus(transaction.status) }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  if (!policy) return null;

  return (
    <div className="space-y-1">
      <Button size="sm" variant="outline" disabled={busy} onClick={() => void pay()}>
        {busy ? t('working') : t('button')}
      </Button>
      {message ? <p className="text-xs text-emerald-700">{message}</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
