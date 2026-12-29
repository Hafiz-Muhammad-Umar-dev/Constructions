import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@cm/ui';
import { ReviewForm } from '@/components/review-form';
import { SaveBuilderButton } from '@/components/save-builder-button';
import { RequestMeetingButton } from '@/components/request-meeting-button';
import { StartConversationButton } from '@/components/start-conversation-button';
import { RatingStars, VerificationBadge } from '@/components/verification-badge';
import {
  IconArrowLeft,
  IconBriefcase,
  IconClock,
  IconExternalLink,
  IconMapPin,
  IconMessage,
  IconShieldCheck,
} from '@/components/icons';
import { Alert, EmptyState } from '@/components/ui-states';
import { ApiError } from '@/lib/api';
import { formatDatePKT, formatDateTimePKT, formatPKR } from '@/lib/format';
import { getProviderDetail, type ProviderDetail, type ProviderProject } from '@/lib/marketplace';

export const dynamic = 'force-dynamic';

function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'B';
  if (words.length === 1) return (words[0] ?? '').slice(0, 2).toUpperCase();
  return `${(words[0] ?? '').charAt(0)}${(words[1] ?? '').charAt(0)}`.toUpperCase();
}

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
      <div className="mx-auto w-full max-w-4xl px-4 py-10 md:px-6 lg:px-8">
        <Alert variant="error">{t('loadError')}</Alert>
      </div>
    );
  }

  const location = provider.location
    ? provider.location.area
      ? `${provider.location.city} — ${provider.location.area}`
      : provider.location.city
    : t('noLocation');

  const rating = provider.rating;
  const totalReviews = rating.count;
  const countByRating = new Map(rating.distribution.map((entry) => [entry.rating, entry.count]));
  const distribution = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: countByRating.get(stars) ?? 0,
  }));

  const stats = [
    { label: t('years'), value: provider.yearsOfExperience ?? '—' },
    { label: t('publishedProjects'), value: provider.publishedProjectsCount },
    { label: t('completedProjects'), value: provider.completedProjectsCount },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 lg:px-8 lg:py-10">
      <div className="space-y-8">
        <Link
          href="/builders"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 transition-colors hover:text-brand-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          <IconArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t('back')}
        </Link>

        <Card className="overflow-hidden">
          <div className="flex h-2 w-full" aria-hidden="true">
            <span className="h-2 flex-1 bg-brand-800" />
            <span className="h-2 w-24 bg-amber-400" />
          </div>
          <CardHeader className="p-6 md:p-8 md:pb-6">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-start xl:justify-between">
              <div className="min-w-0 flex-1 space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  <span className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-900 font-display text-2xl font-semibold text-sand-50 shadow-sm">
                    {monogram(provider.displayName)}
                  </span>
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-display text-3xl leading-tight tracking-tight text-ink md:text-4xl">
                        {provider.displayName}
                      </h1>
                      <VerificationBadge status={provider.verificationStatus} />
                    </div>
                    {provider.organization.name !== provider.displayName ? (
                      <p className="text-sm font-medium text-ink-muted">
                        {provider.organization.name}
                      </p>
                    ) : null}
                    {provider.headline ? (
                      <p className="max-w-2xl text-base leading-relaxed text-ink">
                        {provider.headline}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-sm text-ink-muted">
                      {rating.average === null ? (
                        <span>{t('notRated')}</span>
                      ) : (
                        <span className="inline-flex items-center gap-2">
                          <RatingStars rating={rating.average} />
                          <strong className="font-semibold text-ink">
                            {rating.average.toFixed(1)}
                          </strong>
                          <span>· {t('ratingsCount', { count: rating.count })}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5">
                        <IconMapPin className="h-4 w-4 text-brand-700" />
                        {location}
                      </span>
                      {provider.verificationStatus === 'VERIFIED' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-800">
                          <IconShieldCheck className="h-4 w-4" />
                          {t('verifiedNote')}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>

                {provider.specialties.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {provider.specialties.map((specialty) => (
                      <Badge key={specialty.id} variant="info">
                        {specialty.name}
                      </Badge>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="flex w-full shrink-0 flex-col gap-2 xl:w-64">
                <StartConversationButton providerProfileId={provider.id} />
                <RequestMeetingButton providerProfileId={provider.id} />
                <SaveBuilderButton providerProfileId={provider.id} />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-6 pt-0 md:p-8 md:pt-0">
            <dl className="grid gap-3 border-t border-sand-100 pt-6 sm:grid-cols-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-sand-50 p-4 ring-1 ring-inset ring-sand-200"
                >
                  <dt className="text-xs font-medium text-ink-muted">{stat.label}</dt>
                  <dd className="mt-1.5 font-display text-3xl leading-none text-ink">
                    {stat.value}
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
          <Card>
            <CardHeader>
              <CardTitle>{t('aboutTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-[15px] leading-relaxed text-ink-muted">
              {provider.bio ? <p className="whitespace-pre-line">{provider.bio}</p> : null}
              {provider.organization.description ? (
                <p>{provider.organization.description}</p>
              ) : null}
              {!provider.bio && !provider.organization.description ? (
                <p>{t('aboutEmpty')}</p>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('ratingSummaryTitle')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex items-end gap-3">
                <span className="font-display text-5xl leading-none text-ink">
                  {rating.average === null ? '—' : rating.average.toFixed(1)}
                </span>
                <div className="pb-0.5">
                  <RatingStars rating={rating.average ?? 0} />
                  <p className="mt-1 text-xs text-ink-muted">
                    {t('ratingsCount', { count: rating.count })}
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                {distribution.map((row) => {
                  const width = totalReviews > 0 ? Math.round((row.count / totalReviews) * 100) : 0;
                  return (
                    <div key={row.stars} className="flex items-center gap-2.5 text-xs">
                      <span className="w-8 shrink-0 font-medium text-ink-muted">{row.stars} ★</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand-100">
                        <span
                          className="block h-full rounded-full bg-amber-400"
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <span className="w-5 shrink-0 text-right text-ink-muted">{row.count}</span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl leading-tight tracking-tight text-ink md:text-3xl">
              {t('projectsTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{t('portfolioSubtitle')}</p>
          </div>
          {provider.projects.length === 0 ? (
            <EmptyState icon={<IconBriefcase className="h-5 w-5" />} title={t('projectsEmpty')} />
          ) : (
            <div className="grid gap-5 md:grid-cols-2">
              {provider.projects.map((project) => {
                const images = project.media.filter((media) => media.mediaType === 'IMAGE');
                const cover = images[0];
                const extraImages = images.slice(1);
                const otherMedia = project.media.filter((media) => media.mediaType !== 'IMAGE');
                const meta = [
                  project.category?.name ?? null,
                  projectLocationLabel(project),
                  project.completedAt
                    ? `${t('completedOn')} ${formatDatePKT(project.completedAt)}`
                    : null,
                ].filter((value): value is string => Boolean(value));
                const budget = projectBudgetLabel(project);

                return (
                  <Card
                    key={project.id}
                    className="group flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
                  >
                    {cover ? (
                      <div className="aspect-[16/10] overflow-hidden bg-sand-100">
                        <img
                          src={cover.url}
                          alt={cover.caption ?? project.title}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                    ) : null}
                    <CardHeader className="pb-2">
                      {meta.length > 0 ? (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-ink-muted">
                          {meta.map((item, index) => (
                            <span
                              key={`${project.id}-meta-${index}`}
                              className="inline-flex items-center gap-1"
                            >
                              {index === 0 ? (
                                <IconMapPin className="h-3.5 w-3.5 text-brand-700" />
                              ) : null}
                              {item}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <CardTitle className="mt-2 text-xl">{project.title}</CardTitle>
                      {project.description ? (
                        <CardDescription className="mt-2 line-clamp-4 whitespace-pre-line text-sm leading-relaxed">
                          {project.description}
                        </CardDescription>
                      ) : null}
                    </CardHeader>
                    <CardContent className="mt-auto space-y-3">
                      {budget ? (
                        <div className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-sand-50 px-3 py-2 text-xs ring-1 ring-inset ring-sand-200">
                          <span className="text-ink-muted">{t('budget')}:</span>
                          <span className="font-semibold text-ink">{budget}</span>
                        </div>
                      ) : null}
                      {extraImages.length > 0 || otherMedia.length > 0 ? (
                        <div className="space-y-2 border-t border-sand-100 pt-3">
                          {extraImages.length > 0 ? (
                            <div className="grid grid-cols-3 gap-2">
                              {extraImages.slice(0, 3).map((media) => (
                                <a
                                  key={media.id}
                                  href={media.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="aspect-[4/3] overflow-hidden rounded-lg bg-sand-100 ring-1 ring-inset ring-sand-200"
                                >
                                  <img
                                    src={media.url}
                                    alt={media.caption ?? project.title}
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                                  />
                                </a>
                              ))}
                            </div>
                          ) : null}
                          {otherMedia.length > 0 ? (
                            <div className="flex flex-wrap gap-x-4 gap-y-2">
                              {otherMedia.map((media) => (
                                <a
                                  key={media.id}
                                  href={media.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                                >
                                  {media.caption ?? t('viewMedia')}
                                  <IconExternalLink className="h-3 w-3" />
                                </a>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl leading-tight tracking-tight text-ink md:text-3xl">
              {t('reviewsTitle')}
            </h2>
            <p className="mt-1 text-sm text-ink-muted">{t('reviewsSubtitle')}</p>
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="space-y-3">
              {provider.reviews.length === 0 ? (
                <EmptyState icon={<IconMessage className="h-5 w-5" />} title={t('reviewsEmpty')} />
              ) : (
                provider.reviews.map((review) => (
                  <Card key={review.id}>
                    <CardContent className="space-y-3 p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-bold text-brand-800 ring-1 ring-inset ring-brand-100">
                            {monogram(review.author.fullName)}
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-ink">
                              {review.author.fullName}
                            </p>
                            <p className="mt-0.5 text-xs text-ink-muted">
                              {formatDateTimePKT(review.createdAt)}
                            </p>
                          </div>
                        </div>
                        <RatingStars rating={review.rating} />
                      </div>
                      {review.comment ? (
                        <p className="text-sm leading-relaxed text-ink">{review.comment}</p>
                      ) : null}
                    </CardContent>
                  </Card>
                ))
              )}
              {provider.reviews.length === 0 && provider.rating.count > 0 ? (
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <IconClock className="h-3.5 w-3.5" />
                  {t('ratingsCount', { count: provider.rating.count })}
                </p>
              ) : null}
            </div>
            <ReviewForm providerProfileId={provider.id} />
          </div>
        </section>
      </div>
    </div>
  );
}
