'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, Card, CardContent, Textarea, buttonVariants, cn } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { fetchCurrentUser, getStoredToken, type SessionUser } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import {
  deleteMessage,
  getConversation,
  getMessages,
  markConversationRead,
  sendMessage,
  type ChatMessage,
  type ConversationSummary,
} from '@/lib/messaging';
import { IconArrowLeft, IconMessage, IconSend, IconTrash } from './icons';
import { Alert, LoadingState } from './ui-states';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${(parts[0] ?? '').charAt(0)}${(parts[parts.length - 1] ?? '').charAt(0)}`.toUpperCase();
}

export function ChatThread({
  conversationId,
  basePath,
}: {
  conversationId: string;
  basePath: string;
}) {
  const t = useTranslations('messaging.thread');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [conversation, setConversation] = useState<ConversationSummary | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stored = getStoredToken();
    setToken(stored);
    setTokenLoaded(true);
    if (stored) {
      void fetchCurrentUser(stored).then((current) => setUser(current));
    }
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
      getConversation(token, conversationId),
      getMessages(token, conversationId, { limit: 50 }),
    ])
      .then(([conversationData, messageData]) => {
        if (cancelled) return;
        setConversation(conversationData);
        setMessages(messageData.items);
        void markConversationRead(token, conversationId).catch(() => undefined);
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
  }, [token, tokenLoaded, conversationId]);

  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      getMessages(token, conversationId, { limit: 50 })
        .then((messageData) => setMessages(messageData.items))
        .catch(() => undefined);
    }, 5000);
    return () => clearInterval(interval);
  }, [token, conversationId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  async function refreshMessages(): Promise<void> {
    if (!token) return;
    const messageData = await getMessages(token, conversationId, { limit: 50 });
    setMessages(messageData.items);
  }

  async function submit(): Promise<void> {
    const body = draft.trim();
    if (!token || body === '' || sending) return;
    setSending(true);
    setError(null);
    try {
      const sent = await sendMessage(token, conversationId, body);
      setDraft('');
      setMessages((current) => [...current, sent]);
      void markConversationRead(token, conversationId).catch(() => undefined);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('sendError'));
    } finally {
      setSending(false);
    }
  }

  async function removeMessage(messageId: string): Promise<void> {
    if (!token) return;
    if (!window.confirm(t('deleteConfirm'))) return;
    setBusyId(messageId);
    setError(null);
    try {
      await deleteMessage(token, messageId);
      await refreshMessages();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('sendError'));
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
          <Link href="/sign-in" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (!conversation) {
    return (
      <div className="space-y-4">
        <Link
          href={basePath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-900"
        >
          <IconArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t('back')}
        </Link>
        <Alert variant="error">{error ?? t('loadError')}</Alert>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <Link
          href={basePath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <IconArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t('back')}
        </Link>
        <div className="flex items-center gap-3.5">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-900 font-display text-lg font-semibold text-sand-50">
            {initials(conversation.displayTitle)}
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl leading-tight tracking-tight text-ink md:text-3xl">
              {conversation.displayTitle}
            </h1>
            {conversation.displaySubtitle &&
            conversation.displaySubtitle !== conversation.displayTitle ? (
              <p className="mt-0.5 text-sm text-ink-muted">{conversation.displaySubtitle}</p>
            ) : null}
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardContent className="flex h-[62vh] min-h-[420px] flex-col gap-0 p-0">
          <div className="flex-1 space-y-3 overflow-y-auto bg-sand-50/70 p-4 md:p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-ink-muted">
                <span className="mb-3 grid h-11 w-11 place-items-center rounded-2xl bg-white text-brand-700 ring-1 ring-inset ring-sand-200">
                  <IconMessage className="h-5 w-5" />
                </span>
                <p className="text-sm">{t('empty')}</p>
              </div>
            ) : null}
            {messages.map((message) => {
              const own = user?.id === message.senderId;
              return (
                <div key={message.id} className={cn('flex', own ? 'justify-end' : 'justify-start')}>
                  <div
                    className={cn(
                      'max-w-[84%] space-y-1.5 rounded-2xl px-4 py-3 text-sm shadow-sm sm:max-w-[72%]',
                      own
                        ? 'rounded-br-md bg-brand-800 text-white'
                        : 'rounded-bl-md border border-sand-200 bg-white text-ink',
                    )}
                  >
                    {!own ? (
                      <p className="text-xs font-semibold text-brand-700">
                        {message.sender.fullName}
                      </p>
                    ) : null}
                    {message.deleted ? (
                      <p className="italic opacity-75">{t('deleted')}</p>
                    ) : (
                      <p className="whitespace-pre-line break-words leading-relaxed">
                        {message.body}
                      </p>
                    )}
                    <div
                      className={cn(
                        'flex flex-wrap items-center gap-2.5 text-[11px]',
                        own ? 'text-brand-100' : 'text-ink-muted',
                      )}
                    >
                      <span>{formatDateTimePKT(message.createdAt)}</span>
                      {message.editedAt && !message.deleted ? <span>{t('edited')}</span> : null}
                      {own && !message.deleted ? (
                        <button
                          type="button"
                          className="inline-flex items-center gap-1 underline underline-offset-2 disabled:opacity-50"
                          disabled={busyId === message.id}
                          onClick={() => void removeMessage(message.id)}
                        >
                          <IconTrash className="h-3 w-3" />
                          {t('delete')}
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {error ? (
            <div className="border-t border-sand-200 bg-white px-4 py-3">
              <Alert variant="error">{error}</Alert>
            </div>
          ) : null}

          <form
            className="flex items-end gap-2 border-t border-sand-200 bg-white p-3 md:p-4"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <Textarea
              id="chat-message"
              aria-label={t('inputLabel')}
              className="max-h-40 min-h-11 flex-1 resize-none py-2.5"
              rows={1}
              maxLength={4000}
              placeholder={t('placeholder')}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  void submit();
                }
              }}
            />
            <Button type="submit" className="shrink-0" disabled={sending || draft.trim() === ''}>
              <IconSend className="h-4 w-4" />
              {sending ? t('sending') : t('send')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
