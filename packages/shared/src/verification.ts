import type { ProviderVerificationStatus } from './marketplace';

export const VERIFICATION_CASE_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type VerificationCaseStatus = (typeof VERIFICATION_CASE_STATUSES)[number];

export function isVerificationCaseStatus(value: unknown): value is VerificationCaseStatus {
  return (
    typeof value === 'string' && (VERIFICATION_CASE_STATUSES as readonly string[]).includes(value)
  );
}

export function providerVerificationStatusForCase(
  status: VerificationCaseStatus,
): ProviderVerificationStatus {
  if (status === 'APPROVED') return 'VERIFIED';
  if (status === 'REJECTED') return 'REJECTED';
  return 'PENDING';
}
