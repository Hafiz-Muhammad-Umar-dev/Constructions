import { apiFetch } from './api';
import { buildQueryString } from './marketplace';

export interface VerificationCaseItem {
  id: string;
  status: string;
  organizationId: string;
  providerProfileId: string | null;
  providerName: string | null;
  providerReference: string | null;
  reviewerNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string; slug: string };
  providerProfile: { id: string; displayName: string; verificationStatus: string } | null;
  submittedBy: { id: string; email: string; fullName: string };
  reviewedBy: { id: string; email: string; fullName: string } | null;
}

export interface VerificationListResponse {
  items: VerificationCaseItem[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SubmitVerificationInput {
  providerProfileId: string;
  providerName?: string;
  providerReference?: string | null;
}

export function submitVerification(
  token: string,
  input: SubmitVerificationInput,
): Promise<VerificationCaseItem> {
  return apiFetch<VerificationCaseItem>('/verifications', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function getMyVerifications(
  token: string,
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<VerificationListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<VerificationListResponse>(`/verifications/mine${query ? `?${query}` : ''}`, {
    token,
  });
}

export function getAdminVerifications(
  token: string,
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<VerificationListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<VerificationListResponse>(`/admin/verifications${query ? `?${query}` : ''}`, {
    token,
  });
}

export function getAdminVerification(token: string, id: string): Promise<VerificationCaseItem> {
  return apiFetch<VerificationCaseItem>(`/admin/verifications/${id}`, { token });
}

export function reviewVerification(
  token: string,
  id: string,
  input: { decision: 'APPROVED' | 'REJECTED'; reviewerNote?: string | null },
): Promise<VerificationCaseItem> {
  return apiFetch<VerificationCaseItem>(`/admin/verifications/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(input),
  });
}
