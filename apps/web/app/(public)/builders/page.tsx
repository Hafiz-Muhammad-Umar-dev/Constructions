import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button, Card, CardContent, Input, Label, Select, buttonVariants } from '@cm/ui';
import { ProviderCard } from '@/components/provider-card';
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
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
        <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
      </div>

      <Card>
        <CardContent className="p-4 md:p-6">
          <form method="get" action="/builders" className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="search-q">{t('searchLabel')}</Label>
                <Input
                  id="search-q"
                  name="q"
                  defaultValue={q}
                  placeholder={t('searchPlaceholder')}
                />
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
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  name="verifiedOnly"
                  value="true"
                  defaultChecked={verifiedOnly}
                  className="h-4 w-4"
                />
                {t('verifiedOnly')}
              </label>
              <div className="flex gap-2">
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
        <Card>
          <CardContent className="p-6 text-sm text-red-600">{t('loadError')}</CardContent>
        </Card>
      ) : data.results.items.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-600">{t('noResults')}</CardContent>
        </Card>
      ) : (
        <>
          <p className="text-sm text-slate-600">
            {t('resultCount', { total: data.results.total })}
          </p>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              <span className="text-slate-600">{t('pageOf', { page, totalPages })}</span>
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
  );
}
