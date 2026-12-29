'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Select,
  Textarea,
  buttonVariants,
} from '@cm/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import type { ReviewMine } from '@/lib/marketplace';
import { Alert } from './ui-states';
import { useSession } from './session-provider';

const RATING_OPTIONS = [5, 4, 3, 2, 1];

export function ReviewForm({ providerProfileId }: { providerProfileId: string }) {
  const t = useTranslations('marketplace.review');
  const tNav = useTranslations('nav');
  const router = useRouter();
  const { user, loading: sessionLoading } = useSession();
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [myReview, setMyReview] = useState<ReviewMine | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredToken();
    setToken(stored);
    if (!stored) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    apiFetch<ReviewMine[]>('/reviews/mine', { token: stored })
      .then((reviews) => {
        if (cancelled) return;
        const existing =
          reviews.find((review) => review.providerProfileId === providerProfileId) ?? null;
        setMyReview(existing);
        if (existing) {
          setRating(existing.rating);
          setComment(existing.comment ?? '');
        }
      })
      .catch(() => {
        /* ignore lookup failure */
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [providerProfileId]);

  async function submit(): Promise<void> {
    if (!token) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      if (myReview) {
        const updated = await apiFetch<ReviewMine>(`/reviews/${myReview.id}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({ rating, comment: comment.trim() || null }),
        });
        setMyReview({ ...myReview, ...updated });
      } else {
        const created = await apiFetch<ReviewMine>(`/providers/${providerProfileId}/reviews`, {
          method: 'POST',
          token,
          body: JSON.stringify({ rating, comment: comment.trim() || null }),
        });
        setMyReview({ ...created, providerProfileId });
      }
      setSuccess(t('success'));
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(): Promise<void> {
    if (!token || !myReview) return;
    if (!window.confirm(t('deleteConfirm'))) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await apiFetch(`/reviews/${myReview.id}`, { method: 'DELETE', token });
      setMyReview(null);
      setRating(5);
      setComment('');
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading) return null;
  if (user && !user.roles.includes('CUSTOMER')) return null;
  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-sand-200 bg-white px-5 py-8 text-sm font-medium text-ink-muted">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-sand-300 border-t-brand-700" />
        {t('loading')}
      </div>
    );
  }
  if (!token) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-sm leading-relaxed text-ink-muted">
          <p>{t('signInPrompt')}</p>
          <Link href="/sign-in" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle>{myReview ? t('editTitle') : t('createTitle')}</CardTitle>
        <CardDescription>{t('commentPlaceholder')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="review-rating">{t('ratingLabel')}</Label>
            <Select
              id="review-rating"
              value={rating}
              onChange={(event) => setRating(Number(event.target.value))}
              className="max-w-36"
            >
              {RATING_OPTIONS.map((value) => (
                <option key={value} value={value}>
                  {value} / 5
                </option>
              ))}
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="review-comment">{t('commentLabel')}</Label>
            <Textarea
              id="review-comment"
              value={comment}
              maxLength={2000}
              placeholder={t('commentPlaceholder')}
              onChange={(event) => setComment(event.target.value)}
            />
          </div>
          {error ? <Alert variant="error">{error}</Alert> : null}
          {success ? <Alert variant="success">{success}</Alert> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={busy}>
              {myReview ? t('update') : t('submit')}
            </Button>
            {myReview ? (
              <Button type="button" variant="outline" disabled={busy} onClick={() => void remove()}>
                {t('delete')}
              </Button>
            ) : null}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
