import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { buttonVariants, cn } from '@cm/ui';
import { BrandMark } from '@/components/brand-mark';

export default async function NotFound() {
  const t = await getTranslations('notFound');

  return (
    <main
      id="main-content"
      className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-950 px-4 text-center text-sand-50"
    >
      <div className="blueprint-grid absolute inset-0" aria-hidden="true" />
      <div className="relative max-w-lg">
        <BrandMark tone="light" className="justify-center" />
        <p className="mt-10 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-amber-300">
          {t('eyebrow')}
        </p>
        <h1 className="mt-4 font-display text-4xl leading-tight tracking-tight text-sand-50 sm:text-5xl">
          {t('title')}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-sand-200 sm:text-base">{t('body')}</p>
        <Link
          href="/"
          className={cn(
            buttonVariants({ size: 'lg' }),
            'mt-8 bg-amber-400 text-brand-950 hover:bg-amber-300',
          )}
        >
          {t('action')}
        </Link>
      </div>
    </main>
  );
}
