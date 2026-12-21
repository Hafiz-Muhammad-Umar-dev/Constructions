import { apiFetch } from './api';

export interface CatalogLocation {
  id: string;
  slug: string;
  country: string;
  province: string | null;
  city: string;
  area: string | null;
}

export interface ProviderLocation extends CatalogLocation {
  latitude?: number | null;
  longitude?: number | null;
}

export interface Specialty {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectCategoryItem {
  id: string;
  name: string;
  slug: string;
}

export interface ProjectLocation {
  id: string;
  slug: string;
  city: string;
  province: string | null;
  area: string | null;
}

export interface ProviderRating {
  average: number | null;
  count: number;
}

export interface RatingDistributionEntry {
  rating: number;
  count: number;
}

export interface RatingSummary extends ProviderRating {
  distribution: RatingDistributionEntry[];
}

export interface ProviderSummary {
  id: string;
  organizationId: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  verificationStatus: string;
  yearsOfExperience: number | null;
  completedProjectsCount: number;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string; slug: string };
  location: ProviderLocation | null;
  specialties: Specialty[];
  publishedProjectsCount: number;
  rating: ProviderRating;
}

export interface ProviderMine extends Omit<ProviderSummary, 'organization'> {
  organization: { id: string; name: string; slug: string; status: string };
  myRole: string | null;
  canManage: boolean;
}

export interface ProviderProjectMedia {
  id: string;
  mediaType: string;
  url: string;
  caption: string | null;
  sortOrder: number;
}

export interface ProviderProject {
  id: string;
  title: string;
  description: string | null;
  status: string;
  budgetMinPaisa: number | null;
  budgetMaxPaisa: number | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  category: ProjectCategoryItem | null;
  location: ProjectLocation | null;
  media: ProviderProjectMedia[];
}

export interface ProviderReview {
  id: string;
  authorUserId?: string;
  rating: number;
  comment: string | null;
  meetingId: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; fullName: string; avatarUrl: string | null };
}

export interface ProviderDetail extends Omit<ProviderSummary, 'organization' | 'rating'> {
  organization: { id: string; name: string; slug: string; description: string | null };
  rating: RatingSummary;
  projects: ProviderProject[];
  reviews: ProviderReview[];
}

export interface ProviderSearchResponse {
  items: ProviderSummary[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SavedBuilderItem {
  savedAt: string;
  provider: ProviderSummary;
}

export interface SavedBuildersResponse {
  items: SavedBuilderItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReviewMine {
  id: string;
  authorUserId: string;
  providerProfileId: string;
  meetingId: string | null;
  rating: number;
  comment: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  providerProfile?: {
    id: string;
    displayName: string;
    organization: { id: string; name: string; slug: string };
  };
}

export interface ReviewsListResponse {
  items: ProviderReview[];
  total: number;
  page: number;
  pageSize: number;
  summary: RatingSummary;
}

export interface ManagedProjectsResponse {
  items: ProviderProject[];
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === false) continue;
    search.set(key, String(value));
  }
  return search.toString();
}

export interface ProviderSearchParams {
  q?: string;
  city?: string;
  area?: string;
  specialty?: string;
  verifiedOnly?: boolean;
  sort?: 'newest' | 'experience' | 'projects';
  page?: number;
  pageSize?: number;
}

export function searchProviders(
  params: ProviderSearchParams = {},
): Promise<ProviderSearchResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<ProviderSearchResponse>(`/providers${query ? `?${query}` : ''}`);
}

export function getProviderDetail(id: string): Promise<ProviderDetail> {
  return apiFetch<ProviderDetail>(`/providers/${id}`);
}

export function getCatalogLocations(): Promise<CatalogLocation[]> {
  return apiFetch<CatalogLocation[]>('/discovery/locations');
}

export function getCatalogSpecialties(): Promise<Specialty[]> {
  return apiFetch<Specialty[]>('/discovery/specialties');
}

export function getProjectCategories(): Promise<ProjectCategoryItem[]> {
  return apiFetch<ProjectCategoryItem[]>('/discovery/project-categories');
}

export interface SavedBuildersParams {
  page?: number;
  pageSize?: number;
}

export function getSavedBuilders(
  token: string,
  params: SavedBuildersParams = {},
): Promise<SavedBuildersResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<SavedBuildersResponse>(`/saved-builders${query ? `?${query}` : ''}`, { token });
}

export function removeSavedBuilder(
  token: string,
  providerProfileId: string,
): Promise<{ saved: boolean }> {
  return apiFetch<{ saved: boolean }>(`/saved-builders/${providerProfileId}`, {
    method: 'DELETE',
    token,
  });
}

export interface ProjectMediaInput {
  mediaType: 'IMAGE' | 'VIDEO' | 'DOCUMENT';
  url: string;
  caption?: string | null;
  sortOrder?: number;
}

export interface ProjectInput {
  title: string;
  description?: string | null;
  categoryId?: string | null;
  locationId?: string | null;
  budgetMinPaisa?: number | null;
  budgetMaxPaisa?: number | null;
  completedAt?: string | null;
  status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  media?: ProjectMediaInput[];
}

export function getManagedProjects(
  token: string,
  providerProfileId: string,
): Promise<ManagedProjectsResponse> {
  return apiFetch<ManagedProjectsResponse>(`/providers/${providerProfileId}/projects/manage`, {
    token,
  });
}

export function createProviderProject(
  token: string,
  providerProfileId: string,
  input: ProjectInput,
): Promise<ProviderProject> {
  return apiFetch<ProviderProject>(`/providers/${providerProfileId}/projects`, {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function updateProviderProject(
  token: string,
  providerProfileId: string,
  projectId: string,
  input: ProjectInput,
): Promise<ProviderProject> {
  return apiFetch<ProviderProject>(`/providers/${providerProfileId}/projects/${projectId}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(input),
  });
}

export function deleteProviderProject(
  token: string,
  providerProfileId: string,
  projectId: string,
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/providers/${providerProfileId}/projects/${projectId}`, {
    method: 'DELETE',
    token,
  });
}
