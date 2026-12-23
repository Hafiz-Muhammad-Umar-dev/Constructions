import { describe, expect, it } from 'vitest';
import {
  createPaymentIntentSchema,
  createPaymentPolicySchema,
  paymentTransactionListQuerySchema,
  refundTransactionSchema,
  updatePaymentPolicySchema,
  upsertPlatformSettingSchema,
} from './index';

const start = '2027-01-01T00:00:00.000Z';
const end = '2027-12-31T00:00:00.000Z';

describe('payment policy schemas', () => {
  it('applies defaults and normalizes currency', () => {
    const parsed = createPaymentPolicySchema.parse({
      name: '  Meeting fee  ',
      feeValue: 50000,
      currency: 'pkr',
    });
    expect(parsed).toMatchObject({
      name: 'Meeting fee',
      scope: 'PLATFORM_SERVICE_FEE',
      trigger: 'MANUAL',
      feeType: 'FIXED',
      feeValue: 50000,
      currency: 'PKR',
      active: true,
    });
  });

  it('rejects invalid fee values, currencies, and effective ranges', () => {
    expect(createPaymentPolicySchema.safeParse({ name: 'Fee', feeValue: -1 }).success).toBe(false);
    expect(
      createPaymentPolicySchema.safeParse({ name: 'Fee', feeValue: 1, feeType: 'PER_HOUR' })
        .success,
    ).toBe(false);
    expect(
      createPaymentPolicySchema.safeParse({ name: 'Fee', feeValue: 1, currency: 'rupees' }).success,
    ).toBe(false);
    expect(
      createPaymentPolicySchema.safeParse({
        name: 'Fee',
        feeValue: 1,
        effectiveFrom: end,
        effectiveTo: start,
      }).success,
    ).toBe(false);
  });

  it('requires at least one field when updating a policy', () => {
    expect(updatePaymentPolicySchema.safeParse({}).success).toBe(false);
    expect(updatePaymentPolicySchema.safeParse({ active: false }).success).toBe(true);
    expect(updatePaymentPolicySchema.safeParse({ feeValue: 100 }).success).toBe(true);
  });
});

describe('payment transaction schemas', () => {
  it('validates payment intents', () => {
    expect(createPaymentIntentSchema.safeParse({}).success).toBe(true);
    expect(
      createPaymentIntentSchema.safeParse({
        policyId: 'policy-1',
        meetingId: 'meeting-1',
        baseAmount: 500000,
        idempotencyKey: 'intent-2026-01',
      }).success,
    ).toBe(true);
    expect(createPaymentIntentSchema.safeParse({ idempotencyKey: 'short' }).success).toBe(false);
    expect(createPaymentIntentSchema.safeParse({ baseAmount: -5 }).success).toBe(false);
    expect(createPaymentIntentSchema.safeParse({ unknown: true }).success).toBe(false);
  });

  it('validates refunds and defaults when body omitted', () => {
    expect(refundTransactionSchema.parse(undefined)).toEqual({});
    expect(refundTransactionSchema.safeParse({ amount: 1500 }).success).toBe(true);
    expect(refundTransactionSchema.safeParse({ amount: 0 }).success).toBe(false);
    expect(refundTransactionSchema.safeParse({ reason: 'Duplicate charge' }).success).toBe(true);
  });

  it('validates transaction list filters', () => {
    expect(paymentTransactionListQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
    expect(paymentTransactionListQuerySchema.parse({ status: 'SUCCEEDED', page: '2' })).toEqual({
      status: 'SUCCEEDED',
      page: 2,
      pageSize: 20,
    });
    expect(paymentTransactionListQuerySchema.safeParse({ status: 'PAID' }).success).toBe(false);
  });
});

describe('platform setting schema', () => {
  it('accepts arbitrary string values with optional description', () => {
    expect(
      upsertPlatformSettingSchema.safeParse({ value: 'PKR', description: 'Default currency' })
        .success,
    ).toBe(true);
    expect(upsertPlatformSettingSchema.safeParse({ value: '' }).success).toBe(true);
    expect(upsertPlatformSettingSchema.safeParse({}).success).toBe(false);
    expect(upsertPlatformSettingSchema.safeParse({ value: 'x', extra: true }).success).toBe(false);
  });
});
