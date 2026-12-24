'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Button, Label, Select, Textarea } from '@cm/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import type { ReviewMine } from '@/lib/marketplace';
import { useSession } from './session-provider';

const RATING_OPTIONS = [5, 4, 3, 2, 1];

export function ReviewForm({ providerProfileId }: { providerProfileId: string }) {
  const t = useTranslations('marketplace.review');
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
  if (loading) return <p className="text-sm text-slate-500">{t('loading')}</p>;
  if (!token) return <p className="text-sm text-slate-600">{t('signInPrompt')}</p>;

  return (
    <form
      className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 className="text-base font-semibold text-slate-900">
        {myReview ? t('editTitle') : t('createTitle')}
      </h3>
      <div className="space-y-1.5">
        <Label htmlFor="review-rating">{t('ratingLabel')}</Label>
        <Select
          id="review-rating"
          value={rating}
          onChange={(event) => setRating(Number(event.target.value))}
          className="max-w-32"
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
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      {success ? <p className="text-sm text-emerald-700">{success}</p> : null}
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
  );
}
