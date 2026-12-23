import { describe, expect, it } from 'vitest';
import { isVerificationCaseStatus, providerVerificationStatusForCase } from './verification';

describe('verification helpers', () => {
  it('recognizes verification case statuses', () => {
    expect(isVerificationCaseStatus('PENDING')).toBe(true);
    expect(isVerificationCaseStatus('APPROVED')).toBe(true);
    expect(isVerificationCaseStatus('REJECTED')).toBe(true);
    expect(isVerificationCaseStatus('VERIFIED')).toBe(false);
    expect(isVerificationCaseStatus(null)).toBe(false);
  });

  it('maps case statuses to provider verification statuses', () => {
    expect(providerVerificationStatusForCase('PENDING')).toBe('PENDING');
    expect(providerVerificationStatusForCase('APPROVED')).toBe('VERIFIED');
    expect(providerVerificationStatusForCase('REJECTED')).toBe('REJECTED');
  });
});
