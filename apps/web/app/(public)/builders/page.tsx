import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button, Card, CardContent, Input, Label, Select, buttonVariants } from '@cm/ui';
import { IconBuilding, IconSearch } from '@/components/icons';
import { ProviderCard } from '@/components/provider-card';
import { Alert, EmptyState, PageHeader } from '@/components/ui-states';
import {
  buildQueryString,
  getCatalogLocations,
  getCatalogSpecialties,
  searchProviders,
  type CatalogLocation,
  type ProviderSearchResponse,
  type Specialty,
} from '@/lib/marketplace';

export const dynamic = 'force-dynamic';

type SearchParamsRecord = Record<string, string | string[] | undefined>;
type SortOption = 'newest' | 'experience' | 'projects';

const SORT_OPTIONS: readonly SortOption[] = ['newest', 'experience', 'projects'];

function firstValue(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function isSortOption(value: string): value is SortOption {
  return (SORT_OPTIONS as readonly string[]).includes(value);
}

export default async function BuildersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const t = await getTranslations('marketplace.discover');
  const resolved = await searchParams;

  const q = firstValue(resolved.q).trim();
  const city = firstValue(resolved.city);
  const specialty = firstValue(resolved.specialty);
  const verifiedOnly = firstValue(resolved.verifiedOnly) === 'true';
  const sortRaw = firstValue(resolved.sort);
  const sort: SortOption = isSortOption(sortRaw) ? sortRaw : 'newest';
  const pageRaw = Number(firstValue(resolved.page));
  const page = Number.isInteger(pageRaw) && pageRaw > 0 ? pageRaw : 1;

  let data: {
    results: ProviderSearchResponse;
    locations: CatalogLocation[];
    specialties: Specialty[];
  } | null = null;

  try {
    const [results, locations, specialties] = await Promise.all([
      searchProviders({
        q: q || undefined,
        city: city || undefined,
        specialty: specialty || undefined,
        verifiedOnly,
        sort,
        page,
      }),
      getCatalogLocations(),
      getCatalogSpecialties(),
    ]);
    data = { results, locations, specialties };
  } catch {
    data = null;
  }

  const cities = data
    ? Array.from(new Set(data.locations.map((location) => location.city))).sort((a, b) =>
        a.localeCompare(b),
      )
    : [];
  const totalPages = data ? Math.max(1, Math.ceil(data.results.total / data.results.pageSize)) : 1;

  function pageHref(targetPage: number): string {
    const query = buildQueryString({
      q,
      city,
      specialty,
      verifiedOnly,
      sort,
      page: targetPage,
    });
    return query ? `/builders?${query}` : '/builders';
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 md:px-6 lg:px-8 lg:py-12">
      <div className="space-y-8">
        <PageHeader eyebrow={t('eyebrow')} title={t('title')} description={t('subtitle')} />

        <Card>
          <CardContent className="p-5 md:p-6">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold text-ink">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
                <IconSearch className="h-4 w-4" />
              </span>
              {t('filterTitle')}
            </div>
            <form method="get" action="/builders" className="space-y-5">
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                <div className="space-y-1.5">
                  <Label htmlFor="search-q">{t('searchLabel')}</Label>
                  <div className="relative">
                    <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <Input
                      id="search-q"
                      name="q"
                      className="pl-10"
                      defaultValue={q}
                      placeholder={t('searchPlaceholder')}
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="search-city">{t('cityLabel')}</Label>
                  <Select id="search-city" name="city" defaultValue={city}>
                    <option value="">{t('allCities')}</option>
                    {cities.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="search-specialty">{t('specialtyLabel')}</Label>
                  <Select id="search-specialty" name="specialty" defaultValue={specialty}>
                    <option value="">{t('allSpecialties')}</option>
                    {(data?.specialties ?? []).map((item) => (
                      <option key={item.id} value={item.slug}>
                        {item.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="search-sort">{t('sortLabel')}</Label>
                  <Select id="search-sort" name="sort" defaultValue={sort}>
                    <option value="newest">{t('sortNewest')}</option>
                    <option value="experience">{t('sortExperience')}</option>
                    <option value="projects">{t('sortProjects')}</option>
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-sand-100 pt-4">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-sand-200 bg-sand-50 px-3.5 text-sm font-medium text-ink transition-colors hover:border-brand-200">
                  <input
                    type="checkbox"
                    name="verifiedOnly"
                    value="true"
                    defaultChecked={verifiedOnly}
                    className="h-4 w-4 accent-brand-800"
                  />
                  {t('verifiedOnly')}
                </label>
                <div className="flex flex-wrap gap-2">
                  <Link href="/builders" className={buttonVariants({ variant: 'outline' })}>
                    {t('reset')}
                  </Link>
                  <Button type="submit">{t('apply')}</Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {!data ? (
          <Alert variant="error">{t('loadError')}</Alert>
        ) : data.results.items.length === 0 ? (
          <EmptyState
            icon={<IconBuilding className="h-5 w-5" />}
            title={t('emptyTitle')}
            description={t('emptyBody')}
            action={
              <Link href="/builders" className={buttonVariants({ variant: 'outline' })}>
                {t('reset')}
              </Link>
            }
          />
        ) : (
          <>
            <p className="text-sm font-medium text-ink-muted">
              {t('resultCount', { total: data.results.total })}
            </p>
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {data.results.items.map((provider) => (
                <ProviderCard key={provider.id} provider={provider} />
              ))}
            </div>
            {totalPages > 1 ? (
              <nav className="flex items-center justify-between gap-3 pt-2 text-sm">
                {page > 1 ? (
                  <Link
                    href={pageHref(page - 1)}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    {t('previous')}
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-sm font-medium text-ink-muted">
                  {t('pageOf', { page, totalPages })}
                </span>
                {page < totalPages ? (
                  <Link
                    href={pageHref(page + 1)}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    {t('next')}
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
