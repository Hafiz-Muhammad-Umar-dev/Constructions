'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button, Card, CardContent, Textarea } from '@cm/ui';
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
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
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

  if (!conversation) {
    return (
      <Card>
        <CardContent className="p-6 text-sm text-red-600">{error ?? t('loadError')}</CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <Link href={basePath} className="text-sm text-emerald-700 hover:underline">
          ← {t('back')}
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-slate-900">{conversation.displayTitle}</h1>
        {conversation.displaySubtitle ? (
          <p className="text-sm text-slate-500">{conversation.displaySubtitle}</p>
        ) : null}
      </div>

      <Card>
        <CardContent className="flex h-[60vh] flex-col gap-3 p-4">
          <div className="flex-1 space-y-3 overflow-y-auto pr-1">
            {messages.length === 0 ? <p className="text-sm text-slate-500">{t('empty')}</p> : null}
            {messages.map((message) => {
              const own = user?.id === message.senderId;
              return (
                <div key={message.id} className={own ? 'flex justify-end' : 'flex justify-start'}>
                  <div
                    className={`max-w-[80%] space-y-1 rounded-2xl px-4 py-2 text-sm ${
                      own ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    {!own ? (
                      <p className="text-xs font-medium opacity-80">{message.sender.fullName}</p>
                    ) : null}
                    {message.deleted ? (
                      <p className="italic opacity-75">{t('deleted')}</p>
                    ) : (
                      <p className="whitespace-pre-line break-words">{message.body}</p>
                    )}
                    <div
                      className={`flex flex-wrap items-center gap-2 text-[11px] ${
                        own ? 'text-emerald-100' : 'text-slate-500'
                      }`}
                    >
                      <span>{formatDateTimePKT(message.createdAt)}</span>
                      {message.editedAt && !message.deleted ? <span>{t('edited')}</span> : null}
                      {own && !message.deleted ? (
                        <button
                          type="button"
                          className="underline disabled:opacity-50"
                          disabled={busyId === message.id}
                          onClick={() => void removeMessage(message.id)}
                        >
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

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            <Textarea
              id="chat-message"
              aria-label={t('inputLabel')}
              className="min-h-10"
              rows={1}
              maxLength={4000}
              placeholder={t('placeholder')}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <Button type="submit" disabled={sending || draft.trim() === ''}>
              {sending ? t('sending') : t('send')}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
