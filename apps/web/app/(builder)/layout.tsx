import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { SiteHeader } from '@/components/site-header';

export default async function BuilderLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');
  const links = [
    { href: '/builder/profile', label: t('profile') },
    { href: '/builder/portfolio', label: 'Portfolio' },
    { href: '/builder/messages', label: t('messages') },
    { href: '/builder/team', label: 'Team' },
    { href: '/builder/verification', label: 'Verification' },
    { href: '/builder/meetings', label: t('meetings') },
  ];

  return (
    <>
      <SiteHeader />
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <nav className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-sm">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-md px-3 py-1.5 text-slate-600 hover:bg-white hover:text-emerald-700"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <main>{children}</main>
      </div>
    </>
  );
}
