import { z } from 'zod';
import { idSchema } from './common';

const emptyToUndefined = (value: unknown): unknown => (value === '' ? undefined : value);

const optionalQueryText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().min(1).max(max).optional());

const booleanQuery = z.preprocess(
  emptyToUndefined,
  z
    .enum(['true', 'false'])
    .transform((value) => value === 'true')
    .optional(),
);

export const providerSearchSchema = z
  .object({
    q: optionalQueryText(120),
    city: optionalQueryText(80),
    area: optionalQueryText(120),
    specialty: optionalQueryText(80),
    verifiedOnly: booleanQuery,
    sort: z.preprocess(
      emptyToUndefined,
      z.enum(['newest', 'experience', 'projects']).default('newest'),
    ),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(50).default(12),
  })
  .strict();

export const updateProviderProfileSchema = z
  .object({
    displayName: z.string().trim().min(2).max(120).optional(),
    headline: z.string().trim().max(160).nullable().optional(),
    bio: z.string().trim().max(4000).nullable().optional(),
    yearsOfExperience: z.number().int().min(0).max(80).nullable().optional(),
    locationId: idSchema.nullable().optional(),
    specialtyIds: z
      .array(idSchema)
      .max(30)
      .refine((ids) => new Set(ids).size === ids.length, 'Duplicate specialty ids are not allowed')
      .optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided',
  });

export const savedBuilderSchema = z
  .object({
    providerProfileId: idSchema,
  })
  .strict();

export type ProviderSearchInput = z.infer<typeof providerSearchSchema>;
export type UpdateProviderProfileInput = z.infer<typeof updateProviderProfileSchema>;
export type SavedBuilderInput = z.infer<typeof savedBuilderSchema>;
