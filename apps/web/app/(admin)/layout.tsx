import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { RoleGate } from '@/components/role-gate';
import { SiteHeader } from '@/components/site-header';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');
  const links = [
    { href: '/admin/reports', label: 'Reports' },
    { href: '/admin/verification', label: 'Verification' },
    { href: '/admin/payments', label: 'Payments' },
    { href: '/admin/settings', label: 'Settings' },
  ];

  return (
    <RoleGate allowedRoles={['ADMIN']}>
      <SiteHeader />
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-amber-700">
          {t('admin')}
        </p>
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
    </RoleGate>
  );
}
