import { apiFetch } from './api';

export interface PaymentPolicyItem {
  id: string;
  name: string;
  description: string | null;
  scope: string;
  trigger: string;
  feeType: string;
  feeValue: number;
  currency: string;
  active: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentPolicyInput {
  name: string;
  description?: string | null;
  trigger?: string;
  feeType?: 'FIXED' | 'PERCENTAGE';
  feeValue: number;
  currency?: string;
  active?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
}

export interface PlatformSettingItem {
  id: string;
  key: string;
  value: string;
  description: string | null;
  updatedByUserId: string | null;
  updatedBy: { id: string; email: string } | null;
  createdAt: string;
  updatedAt: string;
}

export function getAdminPaymentPolicies(token: string): Promise<{ items: PaymentPolicyItem[] }> {
  return apiFetch<{ items: PaymentPolicyItem[] }>('/admin/payment-policies', { token });
}

export function createAdminPaymentPolicy(
  token: string,
  input: PaymentPolicyInput,
): Promise<PaymentPolicyItem> {
  return apiFetch<PaymentPolicyItem>('/admin/payment-policies', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function updateAdminPaymentPolicy(
  token: string,
  id: string,
  input: Partial<PaymentPolicyInput>,
): Promise<PaymentPolicyItem> {
  return apiFetch<PaymentPolicyItem>(`/admin/payment-policies/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(input),
  });
}

export function deleteAdminPaymentPolicy(token: string, id: string): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/admin/payment-policies/${id}`, {
    method: 'DELETE',
    token,
  });
}

export function getAdminPlatformSettings(token: string): Promise<{ items: PlatformSettingItem[] }> {
  return apiFetch<{ items: PlatformSettingItem[] }>('/admin/settings', { token });
}

export function upsertAdminPlatformSetting(
  token: string,
  key: string,
  input: { value: string; description?: string | null },
): Promise<PlatformSettingItem> {
  return apiFetch<PlatformSettingItem>(`/admin/settings/${encodeURIComponent(key)}`, {
    method: 'PUT',
    token,
    body: JSON.stringify(input),
  });
}
