import { getTranslations } from 'next-intl/server';
import { AuthForm } from '@/components/auth-form';
import { IconBookmark, IconCalendar, IconMessage } from '@/components/icons';

type SearchParamsRecord = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const t = await getTranslations('auth');
  const resolved = await searchParams;
  const modeParam = firstValue(resolved.mode);
  const roleParam = firstValue(resolved.role).toUpperCase();
  const initialMode = modeParam === 'signup' ? 'signUp' : 'signIn';
  const initialRole = roleParam === 'BUILDER' ? 'BUILDER' : 'CUSTOMER';

  const points = [
    { icon: IconBookmark, label: t('splitPoint1') },
    { icon: IconMessage, label: t('splitPoint2') },
    { icon: IconCalendar, label: t('splitPoint3') },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 lg:px-8 lg:py-16">
      <div className="grid overflow-hidden rounded-3xl border border-sand-200 bg-white shadow-card lg:grid-cols-[0.95fr_1.05fr]">
        <aside className="relative overflow-hidden bg-brand-950 p-7 text-sand-50 md:p-10 lg:p-12">
          <div className="blueprint-grid absolute inset-0" aria-hidden="true" />
          <div className="relative">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-300">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              {t('splitEyebrow')}
            </p>
            <h1 className="mt-6 font-display text-3xl leading-tight tracking-tight text-sand-50 sm:text-4xl lg:text-5xl">
              {t('splitTitle')}
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-sand-200 md:text-base">
              {t('splitBody')}
            </p>
            <ul className="mt-8 space-y-3.5">
              {points.map((point) => {
                const Icon = point.icon;
                return (
                  <li key={point.label} className="flex items-start gap-3 text-sm text-sand-100">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/10 text-amber-300 ring-1 ring-inset ring-white/10">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="pt-1.5">{point.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>

        <div className="flex items-center justify-center p-6 sm:p-10 lg:p-12">
          <AuthForm initialMode={initialMode} initialRole={initialRole} />
        </div>
      </div>
    </div>
  );
}
