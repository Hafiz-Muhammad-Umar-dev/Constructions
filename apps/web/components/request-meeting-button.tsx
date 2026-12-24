'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Input, Label } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { requestMeeting } from '@/lib/meetings';
import { useSession } from './session-provider';

export function RequestMeetingButton({ providerProfileId }: { providerProfileId: string }) {
  const t = useTranslations('meetings.request');
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState('');
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function submit(): Promise<void> {
    const token = getStoredToken();
    if (!token) {
      router.push('/sign-in');
      return;
    }
    if ((startAt && !endAt) || (!startAt && endAt)) {
      setError(t('schedulePairError'));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const meeting = await requestMeeting(token, {
        providerProfileId,
        title: title.trim() || undefined,
        scheduledStartAt: startAt ? new Date(startAt).toISOString() : null,
        scheduledEndAt: endAt ? new Date(endAt).toISOString() : null,
      });
      router.push(`/meetings/${meeting.id}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading) return null;
  if (user && !user.roles.includes('CUSTOMER')) return null;

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        {t('button')}
      </Button>
    );
  }

  return (
    <form
      className="w-full max-w-md space-y-2 rounded-lg border border-slate-200 bg-white p-3 shadow-sm"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="space-y-1">
        <Label htmlFor="meeting-title">{t('titleLabel')}</Label>
        <Input
          id="meeting-title"
          maxLength={160}
          value={title}
          placeholder={t('titlePlaceholder')}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="meeting-start">{t('startLabel')}</Label>
          <Input
            id="meeting-start"
            type="datetime-local"
            value={startAt}
            onChange={(event) => setStartAt(event.target.value)}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="meeting-end">{t('endLabel')}</Label>
          <Input
            id="meeting-end"
            type="datetime-local"
            value={endAt}
            onChange={(event) => setEndAt(event.target.value)}
          />
        </div>
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={busy}>
          {busy ? t('working') : t('submit')}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={busy}
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          {t('cancel')}
        </Button>
      </div>
    </form>
  );
}
