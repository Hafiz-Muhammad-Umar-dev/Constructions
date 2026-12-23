import { z } from 'zod';
import { idSchema } from './common';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

export const VERIFICATION_CASE_STATUS_VALUES = ['PENDING', 'APPROVED', 'REJECTED'] as const;

export const submitVerificationSchema = z
  .object({
    providerProfileId: idSchema,
    providerName: z.string().trim().min(2).max(160).optional(),
    providerReference: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export const reviewVerificationSchema = z
  .object({
    decision: z.enum(['APPROVED', 'REJECTED']),
    reviewerNote: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const verificationListQuerySchema = z
  .object({
    status: z.preprocess(emptyToUndefined, z.enum(VERIFICATION_CASE_STATUS_VALUES).optional()),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type SubmitVerificationInput = z.infer<typeof submitVerificationSchema>;
export type ReviewVerificationInput = z.infer<typeof reviewVerificationSchema>;
export type VerificationListQueryInput = z.infer<typeof verificationListQuerySchema>;
