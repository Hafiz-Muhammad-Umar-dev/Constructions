import { getTranslations } from 'next-intl/server';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@cm/ui';

export async function PlaceholderPage({ titleKey }: { titleKey: string }) {
  const tPages = await getTranslations('pages');
  const tPlaceholder = await getTranslations('placeholder');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tPages(titleKey)}</CardTitle>
        <CardDescription>{tPlaceholder('comingSoon')}</CardDescription>
      </CardHeader>
      <CardContent className="text-sm text-slate-600">{tPlaceholder('body')}</CardContent>
    </Card>
  );
}
