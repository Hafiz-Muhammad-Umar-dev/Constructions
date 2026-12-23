import { describe, expect, it } from 'vitest';
import {
  reviewVerificationSchema,
  submitVerificationSchema,
  verificationListQuerySchema,
} from './index';

describe('verification schemas', () => {
  it('validates verification submissions', () => {
    expect(submitVerificationSchema.safeParse({ providerProfileId: 'provider-1' }).success).toBe(
      true,
    );
    const parsed = submitVerificationSchema.parse({
      providerProfileId: 'provider-1',
      providerName: '  Karachi Builders  ',
      providerReference: '  SECP-1234  ',
    });
    expect(parsed.providerName).toBe('Karachi Builders');
    expect(parsed.providerReference).toBe('SECP-1234');

    expect(submitVerificationSchema.safeParse({}).success).toBe(false);
    expect(
      submitVerificationSchema.safeParse({ providerProfileId: 'p', unknown: true }).success,
    ).toBe(false);
    expect(
      submitVerificationSchema.safeParse({ providerProfileId: 'p', providerName: 'A' }).success,
    ).toBe(false);
  });

  it('validates admin review decisions', () => {
    expect(
      reviewVerificationSchema.safeParse({ decision: 'APPROVED', reviewerNote: 'Looks good' })
        .success,
    ).toBe(true);
    expect(reviewVerificationSchema.safeParse({ decision: 'REJECTED' }).success).toBe(true);
    expect(reviewVerificationSchema.safeParse({ decision: 'PENDING' }).success).toBe(false);
    expect(reviewVerificationSchema.safeParse({}).success).toBe(false);
  });

  it('applies pagination and status filters to verification listings', () => {
    expect(verificationListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(verificationListQuerySchema.parse({ status: 'PENDING', page: '2' })).toEqual({
      status: 'PENDING',
      page: 2,
      pageSize: 20,
    });
    expect(verificationListQuerySchema.parse({ status: '' }).status).toBeUndefined();
    expect(verificationListQuerySchema.safeParse({ status: 'VERIFIED' }).success).toBe(false);
  });
});
