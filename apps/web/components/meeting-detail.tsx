'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { Alert, LoadingState } from './ui-states';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  acceptMeeting,
  addMeetingSlots,
  cancelMeeting,
  completeMeeting,
  confirmMeeting,
  getMeeting,
  joinMeeting,
  markMeetingNoShow,
  rejectMeeting,
  type MeetingItem,
} from '@/lib/meetings';
import { IconArrowLeft } from './icons';
import { MeetingFeeButton } from './meeting-fee-button';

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

const SLOT_VARIANT: Record<string, 'default' | 'success' | 'warning' | 'danger'> = {
  PROPOSED: 'warning',
  CONFIRMED: 'success',
  DECLINED: 'default',
  CANCELLED: 'default',
};

export function MeetingDetail({ meetingId, basePath }: { meetingId: string; basePath: string }) {
  const t = useTranslations('meetings.detail');
  const tStatus = useTranslations('meetings.status');
  const tSlotStatus = useTranslations('meetings.slotStatus');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [meeting, setMeeting] = useState<MeetingItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [slotStart, setSlotStart] = useState('');
  const [slotEnd, setSlotEnd] = useState('');
  const [joinUrl, setJoinUrl] = useState<string | null>(null);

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
    getMeeting(token, meetingId)
      .then((result) => {
        if (!cancelled) setMeeting(result);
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
  }, [token, tokenLoaded, meetingId]);

  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      getMeeting(token, meetingId)
        .then((result) => setMeeting(result))
        .catch(() => undefined);
    }, 10000);
    return () => clearInterval(interval);
  }, [token, meetingId]);

  async function perform(action: string, run: (activeToken: string) => Promise<MeetingItem>) {
    if (!token) return;
    setBusyAction(action);
    setError(null);
    try {
      const updated = await run(token);
      setMeeting(updated);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleJoin(): Promise<void> {
    if (!token) return;
    setBusyAction('join');
    setError(null);
    try {
      const result = await joinMeeting(token, meetingId);
      setMeeting(result.meeting);
      setJoinUrl(result.joinUrl);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddSlot(): Promise<void> {
    if (!token) return;
    if (!slotStart || !slotEnd) {
      setError(t('addSlotPairError'));
      return;
    }
    setBusyAction('addSlot');
    setError(null);
    try {
      const updated = await addMeetingSlots(token, meetingId, [
        { startAt: new Date(slotStart).toISOString(), endAt: new Date(slotEnd).toISOString() },
      ]);
      setMeeting(updated);
      setSlotStart('');
      setSlotEnd('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusyAction(null);
    }
  }

  async function handleConfirm(): Promise<void> {
    if (!token) return;
    await perform('confirm', (activeToken) =>
      confirmMeeting(activeToken, meetingId, selectedSlotId ? { slotId: selectedSlotId } : {}),
    );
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

  if (!meeting) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-red-600">{error ?? t('loadError')}</CardContent>
      </Card>
    );
  }

  const isProvider = meeting.myRole === 'PROVIDER';
  const busy = busyAction !== null;
  const proposedSlots = meeting.slots.filter((slot) => slot.status === 'PROPOSED');
  const canCancel = ['REQUESTED', 'ACCEPTED', 'PAYMENT_PENDING', 'CONFIRMED'].includes(
    meeting.status,
  );
  const canJoin = meeting.status === 'CONFIRMED' || meeting.status === 'LIVE';
  const canAddSlots = meeting.status === 'REQUESTED' || meeting.status === 'ACCEPTED';
  const canConfirm =
    selectedSlotId !== '' ||
    Boolean(meeting.scheduledStartAt && meeting.scheduledEndAt) ||
    proposedSlots.length === 0;
  const counterpart = isProvider ? meeting.customer.fullName : meeting.provider.displayName;
  const messagesBase = basePath.startsWith('/builder') ? '/builder/messages' : '/messages';

  return (
    <div className="space-y-6">
      <Link
        href={basePath}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      >
        <IconArrowLeft className="h-4 w-4 rtl:rotate-180" />
        {t('back')}
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl leading-tight tracking-tight text-ink md:text-4xl">
                  {meeting.title ?? t('untitled')}
                </h1>
                <Badge variant={STATUS_VARIANT[meeting.status] ?? 'default'}>
                  {tStatus(meeting.status)}
                </Badge>
              </div>
              <p className="text-sm text-ink-muted">{counterpart}</p>
            </div>
            {meeting.conversationId ? (
              <Link
                href={`${messagesBase}/${meeting.conversationId}`}
                className="text-sm font-medium text-brand-700 hover:underline"
              >
                {t('conversationLink')}
              </Link>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-sand-50 p-4 ring-1 ring-inset ring-sand-200">
              <p className="text-xs text-ink-muted">{t('scheduledLabel')}</p>
              <p className="font-medium text-ink">
                {meeting.scheduledStartAt && meeting.scheduledEndAt
                  ? `${formatDateTimePKT(meeting.scheduledStartAt)} – ${formatDateTimePKT(meeting.scheduledEndAt)}`
                  : meeting.scheduledStartAt
                    ? formatDateTimePKT(meeting.scheduledStartAt)
                    : t('noSchedule')}
              </p>
            </div>
            <div className="rounded-xl bg-sand-50 p-4 ring-1 ring-inset ring-sand-200">
              <p className="text-xs text-ink-muted">{t('participantsTitle')}</p>
              <p className="font-medium text-ink">
                {meeting.participants.map((participant) => participant.fullName).join(', ')}
              </p>
            </div>
          </div>

          {error ? <Alert variant="error">{error}</Alert> : null}

          <div className="flex flex-wrap gap-2">
            {isProvider && meeting.status === 'REQUESTED' ? (
              <>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void perform('accept', (activeToken) => acceptMeeting(activeToken, meetingId))
                  }
                >
                  {busyAction === 'accept' ? t('accepting') : t('accept')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    const reason = window.prompt(t('rejectPrompt')) ?? '';
                    void perform('reject', (activeToken) =>
                      rejectMeeting(activeToken, meetingId, reason.trim() || null),
                    );
                  }}
                >
                  {t('reject')}
                </Button>
              </>
            ) : null}

            {isProvider &&
            (meeting.status === 'ACCEPTED' || meeting.status === 'PAYMENT_PENDING') ? (
              <Button size="sm" disabled={busy || !canConfirm} onClick={() => void handleConfirm()}>
                {busyAction === 'confirm' ? t('confirming') : t('confirm')}
              </Button>
            ) : null}

            {canJoin ? (
              <Button size="sm" variant="outline" disabled={busy} onClick={() => void handleJoin()}>
                {busyAction === 'join' ? t('joining') : t('join')}
              </Button>
            ) : null}

            {isProvider && meeting.status === 'LIVE' ? (
              <Button
                size="sm"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(t('completeConfirm'))) return;
                  void perform('complete', (activeToken) =>
                    completeMeeting(activeToken, meetingId),
                  );
                }}
              >
                {busyAction === 'complete' ? t('completing') : t('complete')}
              </Button>
            ) : null}

            {isProvider && meeting.status === 'CONFIRMED' ? (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(t('noShowConfirm'))) return;
                  void perform('no-show', (activeToken) =>
                    markMeetingNoShow(activeToken, meetingId),
                  );
                }}
              >
                {t('noShow')}
              </Button>
            ) : null}

            {canCancel ? (
              <Button
                size="sm"
                variant="destructive"
                disabled={busy}
                onClick={() => {
                  if (!window.confirm(t('cancelConfirm'))) return;
                  void perform('cancel', (activeToken) => cancelMeeting(activeToken, meetingId));
                }}
              >
                {t('cancelMeeting')}
              </Button>
            ) : null}

            {!isProvider &&
            !['COMPLETED', 'CANCELLED', 'EXPIRED', 'REJECTED', 'NO_SHOW'].includes(
              meeting.status,
            ) ? (
              <MeetingFeeButton meetingId={meeting.id} />
            ) : null}
          </div>

          {joinUrl ? (
            <p className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-900">
              {t('joinReady')}{' '}
              <a href={joinUrl} target="_blank" rel="noreferrer" className="font-medium underline">
                {joinUrl}
              </a>
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('slotsTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {meeting.slots.length === 0 ? (
            <p className="text-sm text-ink-muted">{t('slotsEmpty')}</p>
          ) : (
            <div className="space-y-2">
              {meeting.slots.map((slot) => (
                <label
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-sand-200 p-3 text-sm"
                >
                  <span className="flex items-center gap-2">
                    {isProvider &&
                    (meeting.status === 'ACCEPTED' || meeting.status === 'PAYMENT_PENDING') &&
                    slot.status === 'PROPOSED' ? (
                      <input
                        type="radio"
                        name="meeting-slot"
                        checked={selectedSlotId === slot.id}
                        onChange={() => setSelectedSlotId(slot.id)}
                      />
                    ) : null}
                    {formatDateTimePKT(slot.startAt)} – {formatDateTimePKT(slot.endAt)}
                  </span>
                  <Badge variant={SLOT_VARIANT[slot.status] ?? 'default'}>
                    {tSlotStatus(slot.status)}
                  </Badge>
                </label>
              ))}
            </div>
          )}

          {canAddSlots ? (
            <div className="space-y-2 rounded-md bg-sand-50 p-3">
              <p className="text-sm font-medium text-ink">{t('addSlotTitle')}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="slot-start">{t('addSlotStart')}</Label>
                  <Input
                    id="slot-start"
                    type="datetime-local"
                    value={slotStart}
                    onChange={(event) => setSlotStart(event.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="slot-end">{t('addSlotEnd')}</Label>
                  <Input
                    id="slot-end"
                    type="datetime-local"
                    value={slotEnd}
                    onChange={(event) => setSlotEnd(event.target.value)}
                  />
                </div>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void handleAddSlot()}
              >
                {busyAction === 'addSlot' ? t('addingSlot') : t('addSlot')}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('timelineTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          {meeting.events.length === 0 ? (
            <p className="text-sm text-ink-muted">{t('timelineEmpty')}</p>
          ) : (
            <ul className="space-y-2 text-sm text-ink">
              {meeting.events.map((event) => (
                <li
                  key={event.id}
                  className="flex flex-wrap justify-between gap-2 border-b border-sand-100 pb-2 last:border-0"
                >
                  <span>
                    {event.toStatus
                      ? tStatus(event.toStatus)
                      : (event.reason ?? t('timelineUpdate'))}
                    {event.actorName ? ` · ${event.actorName}` : ''}
                  </span>
                  <span className="text-xs text-ink-muted">
                    {formatDateTimePKT(event.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
