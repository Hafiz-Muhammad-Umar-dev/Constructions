'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { allowedProjectStatusTransitions, isProjectStatus, type ProjectStatus } from '@cm/shared';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  Textarea,
} from '@cm/ui';
import { ApiError, apiFetch } from '@/lib/api';
import { getStoredToken } from '@/lib/auth';
import { formatPKR } from '@/lib/format';
import {
  createProviderProject,
  deleteProviderProject,
  getCatalogLocations,
  getManagedProjects,
  getProjectCategories,
  updateProviderProject,
  type CatalogLocation,
  type ProjectCategoryItem,
  type ProjectInput,
  type ProviderMine,
  type ProviderProject,
} from '@/lib/marketplace';

type MediaType = 'IMAGE' | 'VIDEO' | 'DOCUMENT';

interface MediaRow {
  key: string;
  mediaType: MediaType;
  url: string;
  caption: string;
}

const STATUS_VARIANTS: Record<ProjectStatus, 'default' | 'success' | 'warning'> = {
  DRAFT: 'default',
  PUBLISHED: 'success',
  ARCHIVED: 'warning',
};

function toMediaType(value: string): MediaType {
  return value === 'VIDEO' || value === 'DOCUMENT' ? value : 'IMAGE';
}

function budgetLabel(project: ProviderProject): string | null {
  const { budgetMinPaisa, budgetMaxPaisa } = project;
  if (budgetMinPaisa === null && budgetMaxPaisa === null) return null;
  if (budgetMinPaisa !== null && budgetMaxPaisa !== null) {
    return `${formatPKR(budgetMinPaisa)} – ${formatPKR(budgetMaxPaisa)}`;
  }
  if (budgetMinPaisa !== null) return formatPKR(budgetMinPaisa);
  return budgetMaxPaisa !== null ? formatPKR(budgetMaxPaisa) : null;
}

export function PortfolioManager() {
  const t = useTranslations('marketplace.portfolio');
  const tNav = useTranslations('nav');

  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [profiles, setProfiles] = useState<ProviderMine[]>([]);
  const [locations, setLocations] = useState<CatalogLocation[]>([]);
  const [categories, setCategories] = useState<ProjectCategoryItem[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [projects, setProjects] = useState<ProviderProject[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [completedAt, setCompletedAt] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('DRAFT');
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const mediaKeyRef = useRef(0);

  useEffect(() => {
    const stored = getStoredToken();
    setToken(stored);
    if (!stored) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    void Promise.all([
      apiFetch<ProviderMine[]>('/providers/me', { token: stored }),
      getCatalogLocations(),
      getProjectCategories(),
    ])
      .then(([profileRows, locationRows, categoryRows]) => {
        if (cancelled) return;
        setProfiles(profileRows);
        setLocations(locationRows);
        setCategories(categoryRows);
        const first = profileRows[0];
        if (first) setSelectedId(first.id);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('error'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedProfile = profiles.find((profile) => profile.id === selectedId) ?? profiles[0];
  const canManage = selectedProfile?.canManage ?? false;

  useEffect(() => {
    if (!token || !selectedId || !canManage) {
      setProjects([]);
      return;
    }
    let cancelled = false;
    setProjectsLoading(true);
    getManagedProjects(token, selectedId)
      .then((result) => {
        if (!cancelled) setProjects(result.items);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof ApiError ? err.message : t('error'));
      })
      .finally(() => {
        if (!cancelled) setProjectsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, selectedId, canManage]);

  const statusLabels: Record<ProjectStatus, string> = {
    DRAFT: t('statusDraft'),
    PUBLISHED: t('statusPublished'),
    ARCHIVED: t('statusArchived'),
  };

  const editingProject = editingId
    ? (projects.find((project) => project.id === editingId) ?? null)
    : null;
  const editingStatus: ProjectStatus =
    editingProject && isProjectStatus(editingProject.status) ? editingProject.status : 'DRAFT';
  const statusOptions: ProjectStatus[] = editingProject
    ? [editingStatus, ...allowedProjectStatusTransitions(editingStatus)]
    : ['DRAFT', 'PUBLISHED'];

  function resetForm(): void {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategoryId('');
    setLocationId('');
    setBudgetMin('');
    setBudgetMax('');
    setCompletedAt('');
    setStatus('DRAFT');
    setMedia([]);
    setError(null);
    setSuccess(null);
  }

  function selectProfile(id: string): void {
    setSelectedId(id);
    resetForm();
  }

  function startEdit(project: ProviderProject): void {
    setEditingId(project.id);
    setTitle(project.title);
    setDescription(project.description ?? '');
    setCategoryId(project.category?.id ?? '');
    setLocationId(project.location?.id ?? '');
    setBudgetMin(project.budgetMinPaisa === null ? '' : String(project.budgetMinPaisa / 100));
    setBudgetMax(project.budgetMaxPaisa === null ? '' : String(project.budgetMaxPaisa / 100));
    setCompletedAt(project.completedAt ? project.completedAt.slice(0, 10) : '');
    setStatus(isProjectStatus(project.status) ? project.status : 'DRAFT');
    setMedia(
      project.media.map((item) => ({
        key: `saved-${item.id}`,
        mediaType: toMediaType(item.mediaType),
        url: item.url,
        caption: item.caption ?? '',
      })),
    );
    setError(null);
    setSuccess(null);
  }

  function addMediaRow(): void {
    mediaKeyRef.current += 1;
    const key = `new-${mediaKeyRef.current}`;
    setMedia((current) => [...current, { key, mediaType: 'IMAGE', url: '', caption: '' }]);
  }

  function updateMediaRow(key: string, patch: Partial<MediaRow>): void {
    setMedia((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));
  }

  function removeMediaRow(key: string): void {
    setMedia((current) => current.filter((row) => row.key !== key));
  }

  function parseBudget(value: string): number | null {
    const trimmed = value.trim();
    if (trimmed === '') return null;
    const amount = Number(trimmed);
    if (!Number.isFinite(amount) || amount < 0) {
      throw new ApiError(400, t('invalidBudget'));
    }
    return Math.round(amount * 100);
  }

  async function refreshProjects(): Promise<void> {
    if (!token || !selectedProfile) return;
    const refreshed = await getManagedProjects(token, selectedProfile.id);
    setProjects(refreshed.items);
  }

  async function submit(): Promise<void> {
    if (!token || !selectedProfile) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const input: ProjectInput = {
        title: title.trim(),
        description: description.trim() || null,
        categoryId: categoryId || null,
        locationId: locationId || null,
        budgetMinPaisa: parseBudget(budgetMin),
        budgetMaxPaisa: parseBudget(budgetMax),
        completedAt: completedAt || null,
        status,
        media: media
          .filter((row) => row.url.trim() !== '')
          .map((row, index) => ({
            mediaType: row.mediaType,
            url: row.url.trim(),
            caption: row.caption.trim() || null,
            sortOrder: index,
          })),
      };

      if (editingId) {
        await updateProviderProject(token, selectedProfile.id, editingId, input);
      } else {
        await createProviderProject(token, selectedProfile.id, input);
      }
      await refreshProjects();
      resetForm();
      setSuccess(t('saved'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  async function remove(projectId: string): Promise<void> {
    if (!token || !selectedProfile) return;
    if (!window.confirm(t('deleteConfirm'))) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      await deleteProviderProject(token, selectedProfile.id, projectId);
      await refreshProjects();
      if (editingId === projectId) resetForm();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('error'));
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-slate-500">{t('loading')}</p>;
  }

  if (!token) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6 text-sm text-slate-600">
          <p>{t('signInRequired')}</p>
          <Link href="/sign-in" className="font-medium text-emerald-700 hover:underline">
            {tNav('signIn')}
          </Link>
        </CardContent>
      </Card>
    );
  }

  if (profiles.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('noProfile')}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (!selectedProfile) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('title')}</h1>
          <p className="mt-1 text-sm text-slate-600">{t('subtitle')}</p>
        </div>
        <Link
          href={`/builders/${selectedProfile.id}`}
          className="text-sm font-medium text-emerald-700 hover:underline"
        >
          {t('viewPublic')}
        </Link>
      </div>

      {profiles.length > 1 ? (
        <div className="max-w-xs space-y-1.5">
          <Label htmlFor="portfolio-profile">{t('orgLabel')}</Label>
          <Select
            id="portfolio-profile"
            value={selectedProfile.id}
            onChange={(event) => selectProfile(event.target.value)}
          >
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.organization.name}
              </option>
            ))}
          </Select>
        </div>
      ) : (
        <p className="text-sm text-slate-500">{selectedProfile.organization.name}</p>
      )}

      {!canManage ? (
        <Card>
          <CardContent className="p-6 text-sm text-slate-600">{t('readOnly')}</CardContent>
        </Card>
      ) : (
        <>
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          {success ? <p className="text-sm text-emerald-700">{success}</p> : null}

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">{t('projectsTitle')}</h2>
            {projectsLoading ? (
              <p className="text-sm text-slate-500">{t('loadingProjects')}</p>
            ) : projects.length === 0 ? (
              <p className="text-sm text-slate-600">{t('empty')}</p>
            ) : (
              <div className="space-y-3">
                {projects.map((project) => {
                  const projectStatus = isProjectStatus(project.status) ? project.status : 'DRAFT';
                  const meta = [
                    project.category?.name ?? null,
                    project.location
                      ? project.location.area
                        ? `${project.location.city} — ${project.location.area}`
                        : project.location.city
                      : null,
                    budgetLabel(project),
                  ].filter((value): value is string => Boolean(value));

                  return (
                    <Card key={project.id}>
                      <CardContent className="flex flex-wrap items-start justify-between gap-3 p-4">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-semibold text-slate-900">{project.title}</h3>
                            <Badge variant={STATUS_VARIANTS[projectStatus]}>
                              {statusLabels[projectStatus]}
                            </Badge>
                          </div>
                          {meta.length > 0 ? (
                            <p className="text-xs text-slate-500">{meta.join(' · ')}</p>
                          ) : null}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => startEdit(project)}
                          >
                            {t('edit')}
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={busy}
                            onClick={() => void remove(project.id)}
                          >
                            {t('delete')}
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          <Card>
            <CardHeader>
              <CardTitle>{editingId ? t('editTitle') : t('createTitle')}</CardTitle>
              {editingProject ? <CardDescription>{editingProject.title}</CardDescription> : null}
            </CardHeader>
            <CardContent>
              <form
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submit();
                }}
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="project-title">{t('projectTitle')}</Label>
                    <Input
                      id="project-title"
                      required
                      minLength={3}
                      maxLength={160}
                      value={title}
                      onChange={(event) => setTitle(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="project-status">{t('status')}</Label>
                    <Select
                      id="project-status"
                      value={status}
                      onChange={(event) => setStatus(event.target.value as ProjectStatus)}
                    >
                      {statusOptions.map((option) => (
                        <option key={option} value={option}>
                          {statusLabels[option]}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="project-category">{t('category')}</Label>
                    <Select
                      id="project-category"
                      value={categoryId}
                      onChange={(event) => setCategoryId(event.target.value)}
                    >
                      <option value="">{t('noCategory')}</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="project-location">{t('location')}</Label>
                    <Select
                      id="project-location"
                      value={locationId}
                      onChange={(event) => setLocationId(event.target.value)}
                    >
                      <option value="">{t('noLocation')}</option>
                      {locations.map((location) => (
                        <option key={location.id} value={location.id}>
                          {location.area ? `${location.city} — ${location.area}` : location.city}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="project-budget-min">{t('budgetMin')}</Label>
                    <Input
                      id="project-budget-min"
                      type="number"
                      min={0}
                      step={1}
                      value={budgetMin}
                      onChange={(event) => setBudgetMin(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="project-budget-max">{t('budgetMax')}</Label>
                    <Input
                      id="project-budget-max"
                      type="number"
                      min={0}
                      step={1}
                      value={budgetMax}
                      onChange={(event) => setBudgetMax(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="project-completed">{t('completedAt')}</Label>
                    <Input
                      id="project-completed"
                      type="date"
                      value={completedAt}
                      onChange={(event) => setCompletedAt(event.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="project-description">{t('description')}</Label>
                  <Textarea
                    id="project-description"
                    maxLength={5000}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Label>{t('mediaTitle')}</Label>
                    <Button size="sm" variant="outline" onClick={addMediaRow}>
                      {t('addMedia')}
                    </Button>
                  </div>
                  {media.length > 0 ? (
                    <div className="space-y-2">
                      {media.map((row) => (
                        <div
                          key={row.key}
                          className="grid gap-2 rounded-md border border-slate-200 p-2 md:grid-cols-[140px_1fr_1fr_auto]"
                        >
                          <Select
                            aria-label={t('mediaType')}
                            value={row.mediaType}
                            onChange={(event) =>
                              updateMediaRow(row.key, {
                                mediaType: toMediaType(event.target.value),
                              })
                            }
                          >
                            <option value="IMAGE">{t('mediaTypeImage')}</option>
                            <option value="VIDEO">{t('mediaTypeVideo')}</option>
                            <option value="DOCUMENT">{t('mediaTypeDocument')}</option>
                          </Select>
                          <Input
                            aria-label={t('mediaUrl')}
                            placeholder="https://…"
                            value={row.url}
                            onChange={(event) =>
                              updateMediaRow(row.key, { url: event.target.value })
                            }
                          />
                          <Input
                            aria-label={t('mediaCaption')}
                            placeholder={t('mediaCaption')}
                            value={row.caption}
                            onChange={(event) =>
                              updateMediaRow(row.key, { caption: event.target.value })
                            }
                          />
                          <Button size="sm" variant="ghost" onClick={() => removeMediaRow(row.key)}>
                            {t('removeMedia')}
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button type="submit" disabled={busy}>
                    {editingId ? t('save') : t('create')}
                  </Button>
                  {editingId ? (
                    <Button variant="outline" disabled={busy} onClick={resetForm}>
                      {t('cancel')}
                    </Button>
                  ) : null}
                </div>
              </form>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
