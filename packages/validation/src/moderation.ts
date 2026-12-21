import { z } from 'zod';
import { idSchema } from './common';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

export const REPORT_TARGET_TYPES = [
  'MESSAGE',
  'CONVERSATION',
  'PROVIDER',
  'USER',
  'REVIEW',
] as const;

export const REPORT_REASONS = ['SPAM', 'ABUSE', 'SCAM', 'OFF_PLATFORM', 'OTHER'] as const;

export const REPORT_STATUSES = ['OPEN', 'RESOLVED', 'DISMISSED'] as const;

export const createReportSchema = z
  .object({
    targetType: z.enum(REPORT_TARGET_TYPES),
    targetId: idSchema,
    reason: z.enum(REPORT_REASONS),
    details: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const updateReportSchema = z
  .object({
    status: z.enum(['RESOLVED', 'DISMISSED']),
    resolutionNote: z.string().trim().max(2000).nullable().optional(),
  })
  .strict();

export const reportListQuerySchema = z
  .object({
    status: z.preprocess(emptyToUndefined, z.enum(REPORT_STATUSES).optional()),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type UpdateReportInput = z.infer<typeof updateReportSchema>;
export type ReportListQueryInput = z.infer<typeof reportListQuerySchema>;
