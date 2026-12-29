'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { getPrimaryAccessRole } from '@cm/shared';
import { BrandMark } from './brand-mark';
import { useSession } from './session-provider';

export function SiteFooter() {
  const t = useTranslations('footer');
  const tNav = useTranslations('nav');
  const router = useRouter();
  const { user, loading, signOut } = useSession();
  const year = new Date().getFullYear();

  const role = loading ? 'GUEST' : getPrimaryAccessRole(user?.roles ?? []);
  const workspaceHref =
    role === 'ADMIN' ? '/admin/reports' : role === 'BUILDER' ? '/builder/profile' : '/dashboard';
  const workspaceLabel =
    role === 'ADMIN'
      ? tNav('adminConsole')
      : role === 'BUILDER'
        ? tNav('builderWorkspace')
        : tNav('dashboard');

  async function handleSignOut(): Promise<void> {
    await signOut();
    router.push('/sign-in');
    router.refresh();
  }

  return (
    <footer className="mt-16 bg-brand-950 text-sand-100">
      <div className="blueprint-grid">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
            <div>
              <BrandMark tone="light" />
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-sand-300">{t('tagline')}</p>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                {t('exploreTitle')}
              </h2>
              <ul className="mt-4 space-y-1">
                <li>
                  <Link
                    href="/builders"
                    className="inline-flex min-h-10 items-center text-sm text-sand-200 transition-colors hover:text-white"
                  >
                    {t('exploreDiscover')}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/sign-in?mode=signup&role=BUILDER"
                    className="inline-flex min-h-10 items-center text-sm text-sand-200 transition-colors hover:text-white"
                  >
                    {t('listFirm')}
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-300">
                {t('accountTitle')}
              </h2>
              <ul className="mt-4 space-y-1">
                {role === 'GUEST' ? (
                  <>
                    <li>
                      <Link
                        href="/sign-in"
                        className="inline-flex min-h-10 items-center text-sm text-sand-200 transition-colors hover:text-white"
                      >
                        {t('signIn')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/sign-in?mode=signup"
                        className="inline-flex min-h-10 items-center text-sm text-sand-200 transition-colors hover:text-white"
                      >
                        {t('createAccount')}
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li>
                      <Link
                        href={workspaceHref}
                        className="inline-flex min-h-10 items-center text-sm text-sand-200 transition-colors hover:text-white"
                      >
                        {workspaceLabel}
                      </Link>
                    </li>
                    <li>
                      <button
                        type="button"
                        className="inline-flex min-h-10 items-center text-sm text-sand-200 transition-colors hover:text-white"
                        onClick={() => void handleSignOut()}
                      >
                        {t('signOut')}
                      </button>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs leading-relaxed text-sand-400 sm:flex-row sm:items-start sm:justify-between">
            <p className="shrink-0">
              © {year} BuildPK. {t('rights')}
            </p>
            <p className="max-w-2xl sm:text-right">{t('disclaimer')}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
