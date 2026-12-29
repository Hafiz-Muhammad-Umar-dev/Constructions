import { getTranslations } from 'next-intl/server';
import { RoleGate } from '@/components/role-gate';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { WorkspaceNav } from '@/components/workspace-nav';

export default async function CustomerLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');

  return (
    <RoleGate allowedRoles={['CUSTOMER']}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main-content" className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 lg:px-8">
            <WorkspaceNav
              label={t('customerWorkspace')}
              links={[
                { href: '/dashboard', label: t('dashboard'), icon: 'dashboard' },
                { href: '/saved', label: t('saved'), icon: 'saved' },
                { href: '/messages', label: t('messages'), icon: 'messages' },
                { href: '/meetings', label: t('meetings'), icon: 'meetings' },
                { href: '/payments', label: t('payments'), icon: 'payments' },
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
