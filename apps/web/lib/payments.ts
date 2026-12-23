import { apiFetch } from './api';
import { buildQueryString } from './marketplace';

export interface PaymentPolicySummary {
  id: string;
  name: string;
  description: string | null;
  trigger: string;
  feeType: string;
  feeValue: number;
  currency: string;
}

export interface PaymentRefundItem {
  id: string;
  amount: number;
  currency: string;
  status: string;
  reason: string | null;
  gatewayReference: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransactionItem {
  id: string;
  idempotencyKey: string;
  gateway: string;
  gatewayReference: string | null;
  purpose: string;
  status: string;
  amount: number;
  currency: string;
  meetingId: string | null;
  policyId: string | null;
  userId: string | null;
  organizationId: string | null;
  providerProfileId: string | null;
  metadataJson: string | null;
  createdAt: string;
  updatedAt: string;
  refundedAmount: number;
  policy: {
    id: string;
    name: string;
    feeType: string;
    feeValue: number;
    currency: string;
    trigger: string;
    scope: string;
  } | null;
  meeting: { id: string; title: string | null; status: string; providerProfileId: string } | null;
  refunds: PaymentRefundItem[];
  redirectUrl?: string | null;
}

export interface PaymentTransactionListResponse {
  items: PaymentTransactionItem[];
  total: number;
  page: number;
  pageSize: number;
}

export function getActivePaymentPolicies(token: string): Promise<PaymentPolicySummary[]> {
  return apiFetch<PaymentPolicySummary[]>('/payments/policies', { token });
}

export function createPaymentIntent(
  token: string,
  input: {
    policyId?: string;
    meetingId?: string;
    baseAmount?: number;
    idempotencyKey?: string;
  },
): Promise<PaymentTransactionItem> {
  return apiFetch<PaymentTransactionItem>('/payments/intents', {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}

export function getMyPaymentTransactions(
  token: string,
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<PaymentTransactionListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<PaymentTransactionListResponse>(
    `/payments/transactions/mine${query ? `?${query}` : ''}`,
    { token },
  );
}

export function getAdminPaymentTransactions(
  token: string,
  params: { status?: string; page?: number; pageSize?: number } = {},
): Promise<PaymentTransactionListResponse> {
  const query = buildQueryString({ ...params });
  return apiFetch<PaymentTransactionListResponse>(
    `/admin/payments/transactions${query ? `?${query}` : ''}`,
    { token },
  );
}

export function refundAdminPaymentTransaction(
  token: string,
  transactionId: string,
  input: { amount?: number; reason?: string | null },
): Promise<PaymentTransactionItem> {
  return apiFetch<PaymentTransactionItem>(`/admin/payments/transactions/${transactionId}/refund`, {
    method: 'POST',
    token,
    body: JSON.stringify(input),
  });
}
