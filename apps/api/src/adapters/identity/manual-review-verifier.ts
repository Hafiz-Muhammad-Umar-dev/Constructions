import { Injectable } from '@nestjs/common';
import type {
  IdentityVerificationRequest,
  IdentityVerificationResult,
  IdentityVerifier,
} from './identity-verifier.interface';

/**
 * Manual review fallback. There is no free NADRA API; cases stay PENDING until
 * an admin approves or rejects them. No CNIC numbers or images are stored here.
 */
@Injectable()
export class ManualReviewVerifier implements IdentityVerifier {
  readonly provider = 'manual';

  async submit(_request: IdentityVerificationRequest): Promise<IdentityVerificationResult> {
    return { status: 'PENDING' };
  }

  async getStatus(_caseId: string): Promise<IdentityVerificationResult> {
    return { status: 'PENDING' };
  }
}
