export type IdentityVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IdentityVerificationRequest {
  caseId: string;
  providerName: string;
  providerReference?: string;
}

export interface IdentityVerificationResult {
  status: IdentityVerificationStatus;
  providerReference?: string;
  note?: string;
}

export interface IdentityVerifier {
  readonly provider: string;
  submit(request: IdentityVerificationRequest): Promise<IdentityVerificationResult>;
  getStatus(caseId: string): Promise<IdentityVerificationResult>;
}
