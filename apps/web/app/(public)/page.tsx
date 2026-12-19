import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { buttonVariants, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@cm/ui';

export default async function HomePage() {
  const t = await getTranslations('home');

  const steps = [
    { title: t('step1Title'), body: t('step1Body') },
    { title: t('step2Title'), body: t('step2Body') },
    { title: t('step3Title'), body: t('step3Body') },
  ];

  return (
    <div className="space-y-10">
      <section className="rounded-2xl bg-white px-6 py-12 shadow-sm ring-1 ring-slate-200 md:px-12">
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          {t('eyebrow')}
        </p>
        <h1 className="mt-3 max-w-3xl text-3xl font-bold leading-tight text-slate-900 md:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-slate-600">{t('subtitle')}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/builders" className={buttonVariants({ size: 'lg' })}>
            {t('ctaPrimary')}
          </Link>
          <Link
            href="/builder/profile"
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            {t('ctaSecondary')}
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold text-slate-900">{t('howItWorks')}</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <Card key={step.title}>
              <CardHeader>
                <CardDescription>0{index + 1}</CardDescription>
                <CardTitle>{step.title}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-600">{step.body}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle>{t('disclaimerTitle')}</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-amber-900">{t('disclaimerBody')}</CardContent>
        </Card>
      </section>
    </div>
  );
}
