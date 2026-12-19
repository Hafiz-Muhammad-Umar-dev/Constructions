import { z } from 'zod';
import { localeSchema, pkPhoneSchema } from './common';

export const updateUserProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120).optional(),
    phone: pkPhoneSchema.nullable().optional(),
    locale: localeSchema.optional(),
    avatarUrl: z.string().url().max(2048).nullable().optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided',
  });

export const updateUserSettingsSchema = z
  .object({
    notificationsEnabled: z.boolean().optional(),
    locale: localeSchema.optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided',
  });

export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
