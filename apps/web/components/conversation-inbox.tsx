'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import { getConversations, type ConversationListResponse } from '@/lib/messaging';

export function ConversationInbox({ basePath }: { basePath: string }) {
  const t = useTranslations('messaging.inbox');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [tokenLoaded, setTokenLoaded] = useState(false);
  const [data, setData] = useState<ConversationListResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    getConversations(token, { page })
      .then((result) => {
        if (!cancelled) setData(result);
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
  }, [token, tokenLoaded, page]);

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
          <div className="space-y-2">
            {data.items.map((conversation) => (
              <Link
                key={conversation.id}
                href={`${basePath}/${conversation.id}`}
                className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-slate-900">{conversation.displayTitle}</h2>
                      {conversation.unreadCount > 0 ? (
                        <Badge variant="success">
                          {t('unread', { count: conversation.unreadCount })}
                        </Badge>
                      ) : null}
                    </div>
                    {conversation.displaySubtitle ? (
                      <p className="text-xs text-slate-500">{conversation.displaySubtitle}</p>
                    ) : null}
                    <p className="truncate text-sm text-slate-600">
                      {conversation.lastMessage
                        ? conversation.lastMessage.deleted
                          ? t('deletedMessage')
                          : (conversation.lastMessage.body ?? t('noMessages'))
                        : t('noMessages')}
                    </p>
                  </div>
                  {conversation.lastMessage ? (
                    <span className="shrink-0 text-xs text-slate-400">
                      {formatDateTimePKT(conversation.lastMessage.createdAt)}
                    </span>
                  ) : null}
                </div>
              </Link>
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
