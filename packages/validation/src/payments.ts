import { z } from 'zod';
import { idSchema } from './common';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

export const PAYMENT_TRANSACTION_STATUS_VALUES = [
  'PENDING',
  'REQUIRES_ACTION',
  'SUCCEEDED',
  'FAILED',
  'PARTIALLY_REFUNDED',
  'REFUNDED',
] as const;

const currencySchema = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{3}$/, 'Use a 3-letter currency code')
  .transform((value) => value.toUpperCase());

const feeValueSchema = z.number().int().min(0).max(1_000_000_000_000);

function validateEffectiveRange(
  data: { effectiveFrom?: Date | null; effectiveTo?: Date | null },
  ctx: z.RefinementCtx,
): void {
  if (
    data.effectiveFrom &&
    data.effectiveTo &&
    data.effectiveTo.getTime() <= data.effectiveFrom.getTime()
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['effectiveTo'],
      message: 'Effective end must be after effective start',
    });
  }
}

export const paymentPolicyFieldsSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  scope: z.enum(['PLATFORM_SERVICE_FEE']).default('PLATFORM_SERVICE_FEE'),
  trigger: z.string().trim().min(2).max(60).default('MANUAL'),
  feeType: z.enum(['FIXED', 'PERCENTAGE']).default('FIXED'),
  feeValue: feeValueSchema,
  currency: currencySchema.default('PKR'),
  active: z.boolean().default(true),
  effectiveFrom: z.coerce.date().nullable().optional(),
  effectiveTo: z.coerce.date().nullable().optional(),
});

export const createPaymentPolicySchema = paymentPolicyFieldsSchema
  .strict()
  .superRefine(validateEffectiveRange);

export const updatePaymentPolicySchema = z
  .object({
    name: paymentPolicyFieldsSchema.shape.name.optional(),
    description: paymentPolicyFieldsSchema.shape.description,
    scope: paymentPolicyFieldsSchema.shape.scope.optional(),
    trigger: paymentPolicyFieldsSchema.shape.trigger.optional(),
    feeType: paymentPolicyFieldsSchema.shape.feeType.optional(),
    feeValue: feeValueSchema.optional(),
    currency: currencySchema.optional(),
    active: z.boolean().optional(),
    effectiveFrom: z.coerce.date().nullable().optional(),
    effectiveTo: z.coerce.date().nullable().optional(),
  })
  .strict()
  .superRefine(validateEffectiveRange)
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided',
  });

export const settingKeySchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z][a-z0-9_.-]*$/, 'Use lowercase letters, numbers, dots, underscores or hyphens');

export const upsertPlatformSettingSchema = z
  .object({
    value: z.string().max(2000),
    description: z.string().trim().max(500).nullable().optional(),
  })
  .strict();

export const createPaymentIntentSchema = z
  .object({
    policyId: idSchema.optional(),
    meetingId: idSchema.optional(),
    baseAmount: z.number().int().min(1).max(1_000_000_000_000).optional(),
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(100)
      .regex(/^[A-Za-z0-9_.:-]+$/, 'Use letters, numbers, dots, colons, underscores or hyphens')
      .optional(),
  })
  .strict();

export const refundTransactionSchema = z
  .object({
    amount: z.number().int().min(1).max(1_000_000_000_000).optional(),
    reason: z.string().trim().max(500).nullable().optional(),
  })
  .strict()
  .default({});

export const paymentTransactionListQuerySchema = z
  .object({
    status: z.preprocess(emptyToUndefined, z.enum(PAYMENT_TRANSACTION_STATUS_VALUES).optional()),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type CreatePaymentIntentInput = z.infer<typeof createPaymentIntentSchema>;
export type RefundTransactionInput = z.infer<typeof refundTransactionSchema>;
export type PaymentTransactionListQueryInput = z.infer<typeof paymentTransactionListQuerySchema>;
export type CreatePaymentPolicyInput = z.infer<typeof createPaymentPolicySchema>;
export type UpdatePaymentPolicyInput = z.infer<typeof updatePaymentPolicySchema>;
export type UpsertPlatformSettingInput = z.infer<typeof upsertPlatformSettingSchema>;
export type SettingKeyInput = z.infer<typeof settingKeySchema>;
