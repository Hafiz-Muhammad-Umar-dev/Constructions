import { getTranslations } from 'next-intl/server';
import { RoleGate } from '@/components/role-gate';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { WorkspaceNav } from '@/components/workspace-nav';

export default async function BuilderLayout({ children }: { children: React.ReactNode }) {
  const t = await getTranslations('nav');

  return (
    <RoleGate allowedRoles={['BUILDER']}>
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main-content" className="flex-1">
          <div className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6 lg:px-8">
            <WorkspaceNav
              label={t('builderWorkspace')}
              links={[
                { href: '/builder/profile', label: t('profile'), icon: 'profile' },
                { href: '/builder/portfolio', label: t('portfolio'), icon: 'portfolio' },
                { href: '/builder/messages', label: t('messages'), icon: 'messages' },
                { href: '/builder/verification', label: t('verification'), icon: 'verification' },
                { href: '/builder/meetings', label: t('meetings'), icon: 'meetings' },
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
