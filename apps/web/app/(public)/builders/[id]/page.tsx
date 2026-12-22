import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@cm/ui';
import { ReviewForm } from '@/components/review-form';
import { SaveBuilderButton } from '@/components/save-builder-button';
import { RequestMeetingButton } from '@/components/request-meeting-button';
import { StartConversationButton } from '@/components/start-conversation-button';
import { RatingStars, VerificationBadge } from '@/components/verification-badge';
import { ApiError } from '@/lib/api';
import { formatDateTimePKT, formatPKR } from '@/lib/format';
import { getProviderDetail, type ProviderDetail, type ProviderProject } from '@/lib/marketplace';

export const dynamic = 'force-dynamic';

function projectBudgetLabel(project: ProviderProject): string | null {
  const { budgetMinPaisa, budgetMaxPaisa } = project;
  if (budgetMinPaisa === null && budgetMaxPaisa === null) return null;
  if (budgetMinPaisa !== null && budgetMaxPaisa !== null) {
    return `${formatPKR(budgetMinPaisa)} – ${formatPKR(budgetMaxPaisa)}`;
  }
  if (budgetMinPaisa !== null) return formatPKR(budgetMinPaisa);
  return budgetMaxPaisa !== null ? formatPKR(budgetMaxPaisa) : null;
}

function projectLocationLabel(project: ProviderProject): string | null {
  const location = project.location;
  if (!location) return null;
  return location.area ? `${location.city} — ${location.area}` : location.city;
}

export default async function BuilderProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = await getTranslations('marketplace.detail');

  let provider: ProviderDetail;
  try {
    provider = await getProviderDetail(id);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound();
    }
    return (
      <Card>
        <CardContent className="p-6 text-sm text-red-600">{t('loadError')}</CardContent>
      </Card>
    );
  }

  const location = provider.location
    ? provider.location.area
      ? `${provider.location.city} — ${provider.location.area}`
      : provider.location.city
    : t('noLocation');

  return (
    <div className="space-y-8">
      <Link href="/builders" className="text-sm text-emerald-700 hover:underline">
        ← {t('back')}
      </Link>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-2xl">{provider.displayName}</CardTitle>
                <VerificationBadge status={provider.verificationStatus} />
              </div>
              <CardDescription>
                {provider.organization.name}
                {provider.headline ? ` · ${provider.headline}` : ''}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-start gap-2">
              <StartConversationButton providerProfileId={provider.id} />
              <RequestMeetingButton providerProfileId={provider.id} />
              <SaveBuilderButton providerProfileId={provider.id} />
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
            {provider.rating.average === null ? (
              <span>{t('notRated')}</span>
            ) : (
              <span className="flex items-center gap-1.5">
                <RatingStars rating={provider.rating.average} />
                <span className="text-slate-600">
                  {provider.rating.average.toFixed(1)} ·{' '}
                  {t('ratingsCount', { count: provider.rating.count })}
                </span>
              </span>
            )}
            <span>
              {t('location')}: {location}
            </span>
          </div>

          {provider.specialties.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {t('specialties')}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {provider.specialties.map((specialty) => (
                  <Badge key={specialty.id} variant="info">
                    {specialty.name}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {provider.bio ? (
            <p className="whitespace-pre-line text-sm text-slate-700">{provider.bio}</p>
          ) : null}
          {provider.organization.description ? (
            <p className="text-sm text-slate-600">{provider.organization.description}</p>
          ) : null}

          <dl className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{t('years')}</dt>
              <dd className="text-lg font-semibold text-slate-900">
                {provider.yearsOfExperience ?? '—'}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{t('publishedProjects')}</dt>
              <dd className="text-lg font-semibold text-slate-900">
                {provider.publishedProjectsCount}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <dt className="text-xs text-slate-500">{t('completedProjects')}</dt>
              <dd className="text-lg font-semibold text-slate-900">
                {provider.completedProjectsCount}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">{t('projectsTitle')}</h2>
        {provider.projects.length === 0 ? (
          <p className="text-sm text-slate-600">{t('projectsEmpty')}</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {provider.projects.map((project) => {
              const meta = [
                project.category?.name ?? null,
                projectLocationLabel(project),
                project.completedAt
                  ? `${t('completedOn')} ${formatDateTimePKT(project.completedAt)}`
                  : null,
              ].filter((value): value is string => Boolean(value));
              const budget = projectBudgetLabel(project);

              return (
                <Card key={project.id}>
                  <CardHeader>
                    <CardTitle>{project.title}</CardTitle>
                    {meta.length > 0 ? <CardDescription>{meta.join(' · ')}</CardDescription> : null}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {project.description ? (
                      <p className="whitespace-pre-line text-sm text-slate-700">
                        {project.description}
                      </p>
                    ) : null}
                    {budget ? (
                      <p className="text-sm font-medium text-slate-700">
                        {t('budget')}: {budget}
                      </p>
                    ) : null}
                    {project.media.length > 0 ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {project.media.map((media) =>
                          media.mediaType === 'IMAGE' ? (
                            <figure key={media.id} className="space-y-1">
                              <img
                                src={media.url}
                                alt={media.caption ?? project.title}
                                loading="lazy"
                                className="h-40 w-full rounded-md object-cover"
                              />
                              {media.caption ? (
                                <figcaption className="text-xs text-slate-500">
                                  {media.caption}
                                </figcaption>
                              ) : null}
                            </figure>
                          ) : (
                            <a
                              key={media.id}
                              href={media.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm text-emerald-700 hover:underline"
                            >
                              {media.caption ?? t('viewMedia')}
                            </a>
                          ),
                        )}
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">{t('reviewsTitle')}</h2>
        {provider.reviews.length === 0 ? (
          <p className="text-sm text-slate-600">{t('reviewsEmpty')}</p>
        ) : (
          <div className="space-y-3">
            {provider.reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">
                      {review.author.fullName}
                    </span>
                    <RatingStars rating={review.rating} />
                  </div>
                  <p className="text-xs text-slate-500">{formatDateTimePKT(review.createdAt)}</p>
                  {review.comment ? (
                    <p className="text-sm text-slate-700">{review.comment}</p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        <ReviewForm providerProfileId={provider.id} />
      </section>
    </div>
  );
}
