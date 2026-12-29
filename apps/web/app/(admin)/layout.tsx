import { getTranslations } from 'next-intl/server';
import { RoleGate } from '@/components/role-gate';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { WorkspaceNav } from '@/components/workspace-nav';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');

  return (
    <RoleGate allowedRoles={['ADMIN']}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main-content" className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 lg:px-8">
            <WorkspaceNav
              label={t('adminConsole')}
              links={[
                { href: '/admin/reports', label: t('reports'), icon: 'reports' },
                {
                  href: '/admin/verification',
                  label: t('verification'),
                  icon: 'verification',
                },
                { href: '/admin/payments', label: t('payments'), icon: 'payments' },
                { href: '/admin/settings', label: t('settings'), icon: 'settings' },
              ]}
            />
            {children}
          </div>
        </main>
        <SiteFooter />
      </div>
    </RoleGate>
  );
}
