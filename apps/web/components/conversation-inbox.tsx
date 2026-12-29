'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Badge, Button, Card, CardContent, buttonVariants } from '@cm/ui';
import { ApiError } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatDateTimePKT } from '@/lib/format';
import { getConversations, type ConversationListResponse } from '@/lib/messaging';
import { IconChevronRight, IconMessage } from './icons';
import { Alert, EmptyState, LoadingState, PageHeader } from './ui-states';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return (parts[0] ?? '').slice(0, 2).toUpperCase();
  return `${(parts[0] ?? '').charAt(0)}${(parts[parts.length - 1] ?? '').charAt(0)}`.toUpperCase();
}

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
          icon={<IconMessage className="h-5 w-5" />}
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
          <div className="space-y-3">
            {data.items.map((conversation) => (
              <Link
                key={conversation.id}
                href={`${basePath}/${conversation.id}`}
                className="group block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <Card className="transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-brand-200 group-hover:shadow-lift">
                  <CardContent className="flex items-start gap-4 p-4 md:p-5">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-xs font-bold text-brand-800 ring-1 ring-inset ring-brand-100 transition-colors group-hover:bg-brand-800 group-hover:text-white">
                      {initials(conversation.displayTitle)}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-ink">
                          {conversation.displayTitle}
                        </h2>
                        {conversation.unreadCount > 0 ? (
                          <Badge variant="success">
                            {t('unread', { count: conversation.unreadCount })}
                          </Badge>
                        ) : null}
                      </div>
                      {conversation.displaySubtitle &&
                      conversation.displaySubtitle !== conversation.displayTitle ? (
                        <p className="text-xs font-medium text-ink-muted">
                          {conversation.displaySubtitle}
                        </p>
                      ) : null}
                      <p className="truncate text-sm text-ink-muted">
                        {conversation.lastMessage
                          ? conversation.lastMessage.deleted
                            ? t('deletedMessage')
                            : (conversation.lastMessage.body ?? t('noMessages'))
                          : t('noMessages')}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      {conversation.lastMessage ? (
                        <span className="text-xs text-ink-muted">
                          {formatDateTimePKT(conversation.lastMessage.createdAt)}
                        </span>
                      ) : null}
                      <IconChevronRight className="h-4 w-4 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-brand-700 rtl:rotate-180" />
                    </div>
                  </CardContent>
                </Card>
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
