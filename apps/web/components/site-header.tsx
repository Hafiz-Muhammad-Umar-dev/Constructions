import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { AuthNav } from './auth-nav';

export async function SiteHeader() {
  const t = await getTranslations('nav');

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="text-lg font-bold text-emerald-800">
          BuildPK
        </Link>
        <nav className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
          <Link href="/builders" className="hover:text-emerald-700">
            {t('discover')}
          </Link>
          <Link href="/dashboard" className="hover:text-emerald-700">
            {t('dashboard')}
          </Link>
          <Link href="/messages" className="hover:text-emerald-700">
            {t('messages')}
          </Link>
          <Link href="/meetings" className="hover:text-emerald-700">
            {t('meetings')}
          </Link>
          <Link href="/builder/profile" className="hover:text-emerald-700">
            {t('profile')}
          </Link>
          <Link href="/admin/reports" className="hover:text-emerald-700">
            {t('admin')}
          </Link>
          <AuthNav />
        </nav>
      </div>
    </header>
  );
}
