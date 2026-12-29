import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { buttonVariants, cn } from '@cm/ui';
import {
  IconArrowRight,
  IconBadgeCheck,
  IconCalendar,
  IconCheck,
  IconMapPin,
  IconMessage,
  IconSearch,
  IconShieldCheck,
  IconUser,
} from '@/components/icons';

export default async function HomePage() {
  const t = await getTranslations('home');

  const heroPoints = [
    {
      icon: IconBadgeCheck,
      title: t('heroPoint1Title'),
      body: t('heroPoint1Body'),
    },
    {
      icon: IconMessage,
      title: t('heroPoint2Title'),
      body: t('heroPoint2Body'),
    },
    {
      icon: IconCalendar,
      title: t('heroPoint3Title'),
      body: t('heroPoint3Body'),
    },
  ];

  const steps = [
    { number: '01', icon: IconSearch, title: t('step1Title'), body: t('step1Body') },
    { number: '02', icon: IconMessage, title: t('step2Title'), body: t('step2Body') },
    { number: '03', icon: IconCalendar, title: t('step3Title'), body: t('step3Body') },
  ];

  const previewSteps = [t('previewStep1'), t('previewStep2'), t('previewStep3')];

  const customerPoints = [
    t('customerPoint1'),
    t('customerPoint2'),
    t('customerPoint3'),
    t('customerPoint4'),
  ];

  const builderPoints = [
    t('builderPoint1'),
    t('builderPoint2'),
    t('builderPoint3'),
    t('builderPoint4'),
  ];

  return (
    <div>
      <section className="relative overflow-hidden bg-brand-950 text-sand-50">
        <div className="blueprint-grid">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:px-6 md:py-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-8 lg:py-24">
            <div className="animate-rise">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {t('eyebrow')}
              </p>
              <h1 className="mt-6 font-display text-[2.65rem] leading-[1.06] tracking-tight text-sand-50 sm:text-6xl lg:text-[4.35rem]">
                {t('heroTitleLine1')}
                <br />
                <span className="italic text-amber-300">{t('heroTitleLine2')}</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-sand-200 md:text-lg">
                {t('subtitle')}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/builders" className={buttonVariants({ size: 'lg' })}>
                  {t('ctaPrimary')}
                  <IconArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/sign-in?mode=signup&role=BUILDER"
                  className={cn(
                    buttonVariants({ variant: 'outline', size: 'lg' }),
                    'border-white/20 bg-white/5 text-sand-50 hover:border-amber-300/50 hover:bg-white/10 hover:text-white',
                  )}
                >
                  {t('ctaSecondary')}
                </Link>
              </div>

              <div className="mt-10 grid gap-x-6 gap-y-5 border-t border-white/10 pt-7 sm:grid-cols-3">
                {heroPoints.map((point) => {
                  const Icon = point.icon;
                  return (
                    <div key={point.title}>
                      <div className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4 shrink-0 text-amber-300" />
                        <p className="text-sm font-semibold text-sand-50">{point.title}</p>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-sand-300">{point.body}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="animate-rise-delay-1 relative mx-auto w-full max-w-[520px]">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-[2rem] border border-white/10"
              />
              <div
                aria-hidden="true"
                className="absolute -bottom-8 -right-6 h-28 w-28 rounded-full border border-amber-300/20"
              />
              <div className="screen-frame relative rounded-[1.75rem] border border-white/15 bg-white p-5 text-ink sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-700">
                      {t('previewEyebrow')}
                    </p>
                    <p className="mt-1 font-display text-2xl leading-tight">{t('previewTitle')}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                    <IconShieldCheck className="h-3.5 w-3.5" />
                    {t('previewChip3')}
                  </span>
                </div>

                <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-sand-200 bg-sand-50 px-4 py-3 text-sm text-ink-muted">
                  <IconSearch className="h-4 w-4 shrink-0 text-brand-700" />
                  <span className="truncate">{t('previewSearch')}</span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-sand-200 bg-white px-3 py-1.5 text-xs font-medium text-ink">
                    <IconMapPin className="h-3.5 w-3.5 text-brand-700" />
                    {t('previewChip1')}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-sand-200 bg-white px-3 py-1.5 text-xs font-medium text-ink">
                    {t('previewChip2')}
                  </span>
                  <span className="inline-flex items-center rounded-full border border-sand-200 bg-white px-3 py-1.5 text-xs font-medium text-ink">
                    {t('previewChipCommercial')}
                  </span>
                </div>

                <div className="mt-5 rounded-2xl bg-brand-900 p-4 sm:p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                    {t('previewPanelTitle')}
                  </p>
                  <ol className="mt-4 space-y-3.5">
                    {previewSteps.map((step, index) => (
                      <li key={step} className="flex items-center gap-3 text-sm text-sand-100">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-bold text-amber-300 ring-1 ring-inset ring-white/10">
                          {index + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-brand-700">
            {t('howItWorksEyebrow')}
          </p>
          <h2 className="mt-2 font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
            {t('howItWorks')}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted md:text-base">
            {t('howItWorksSubtitle')}
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3 md:gap-5">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article
                key={step.number}
                className="group rounded-2xl border border-sand-200 bg-white p-6 shadow-card transition-all duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
              >
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100 transition-colors duration-300 group-hover:bg-brand-800 group-hover:text-white">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-4xl leading-none text-sand-300">
                    {step.number}
                  </span>
                </div>
                <h3 className="mt-6 text-lg font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.body}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="border-y border-sand-200 bg-sand-100/70">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-20 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl leading-tight tracking-tight text-ink sm:text-4xl">
              {t('audiencesTitle')}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-muted md:text-base">
              {t('audiencesSubtitle')}
            </p>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-2">
            <article className="flex flex-col rounded-3xl border border-sand-200 bg-white p-7 shadow-card md:p-8">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
                <IconUser className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-3xl tracking-tight text-ink">
                {t('customersTitle')}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-muted">
                {t('customersBody')}
              </p>
              <ul className="mt-6 space-y-3">
                {customerPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-ink">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-800">
                      <IconCheck className="h-3 w-3" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <Link href="/builders" className={buttonVariants()}>
                  {t('customersCta')}
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>

            <article className="flex flex-col rounded-3xl border border-brand-800 bg-brand-900 p-7 text-sand-50 shadow-card md:p-8">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/10 text-amber-300 ring-1 ring-inset ring-white/15">
                <IconBadgeCheck className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-3xl tracking-tight text-sand-50">
                {t('buildersTitle')}
              </h3>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-sand-200">
                {t('buildersBody')}
              </p>
              <ul className="mt-6 space-y-3">
                {builderPoints.map((point) => (
                  <li key={point} className="flex items-start gap-3 text-sm text-sand-100">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-400/20 text-amber-300">
                      <IconCheck className="h-3 w-3" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <div className="mt-auto pt-8">
                <Link
                  href="/sign-in?mode=signup&role=BUILDER"
                  className={cn(
                    buttonVariants({ variant: 'outline' }),
                    'border-white/20 bg-white/5 text-sand-50 hover:border-amber-300/50 hover:bg-white/10 hover:text-white',
                  )}
                >
                  {t('buildersCta')}
                  <IconArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pt-14 md:px-6 lg:px-8">
        <div className="flex flex-col gap-4 rounded-3xl border border-sand-200 bg-white p-6 shadow-card sm:flex-row sm:items-start sm:gap-5 md:p-8">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200">
            <IconShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl tracking-tight text-ink">
              {t('disclaimerTitle')}
            </h2>
            <p className="mt-2 max-w-4xl text-sm leading-relaxed text-ink-muted">
              {t('disclaimerBody')}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
