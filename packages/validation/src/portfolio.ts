import { z } from 'zod';
import { idSchema } from './common';

const moneyMinorSchema = z.number().int().min(0).max(1_000_000_000_000);

const httpUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .url('Enter a valid URL')
  .refine((value) => /^https?:\/\//i.test(value), 'Use an http or https URL');

export const projectMediaInputSchema = z
  .object({
    mediaType: z.enum(['IMAGE', 'VIDEO', 'DOCUMENT']).default('IMAGE'),
    url: httpUrlSchema,
    caption: z.string().trim().max(200).nullable().optional(),
    sortOrder: z.number().int().min(0).max(1000).optional(),
  })
  .strict();

const projectFieldsSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(5000).nullable().optional(),
  categoryId: idSchema.nullable().optional(),
  locationId: idSchema.nullable().optional(),
  budgetMinPaisa: moneyMinorSchema.nullable().optional(),
  budgetMaxPaisa: moneyMinorSchema.nullable().optional(),
  completedAt: z.coerce.date().nullable().optional(),
  media: z.array(projectMediaInputSchema).max(12),
});

function validateBudgetRange(
  data: { budgetMinPaisa?: number | null; budgetMaxPaisa?: number | null },
  ctx: z.RefinementCtx,
): void {
  if (
    typeof data.budgetMinPaisa === 'number' &&
    typeof data.budgetMaxPaisa === 'number' &&
    data.budgetMinPaisa > data.budgetMaxPaisa
  ) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['budgetMaxPaisa'],
      message: 'Maximum budget must be greater than or equal to the minimum budget',
    });
  }
}

export const createProjectSchema = projectFieldsSchema
  .extend({
    status: z.enum(['DRAFT', 'PUBLISHED']).default('DRAFT'),
    media: z.array(projectMediaInputSchema).max(12).default([]),
  })
  .strict()
  .superRefine(validateBudgetRange);

export const updateProjectSchema = z
  .object({
    title: projectFieldsSchema.shape.title.optional(),
    description: projectFieldsSchema.shape.description,
    categoryId: projectFieldsSchema.shape.categoryId,
    locationId: projectFieldsSchema.shape.locationId,
    budgetMinPaisa: projectFieldsSchema.shape.budgetMinPaisa,
    budgetMaxPaisa: projectFieldsSchema.shape.budgetMaxPaisa,
    completedAt: projectFieldsSchema.shape.completedAt,
    status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
    media: z.array(projectMediaInputSchema).max(12).optional(),
  })
  .strict()
  .superRefine(validateBudgetRange)
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided',
  });

export const projectListQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export type ProjectMediaInput = z.infer<typeof projectMediaInputSchema>;
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
export type ProjectListQueryInput = z.infer<typeof projectListQuerySchema>;
