import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().email('Invalid email address').max(254);

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

/**
 * Pakistani mobile formats: 03xxxxxxxxx, +923xxxxxxxxx, 00923xxxxxxxxx.
 * Landlines are intentionally not accepted for now (mobile is used for SMS/verification).
 */
export const pkPhoneSchema = z
  .string()
  .trim()
  .regex(/^(?:\+92|0092|0)?3\d{9}$/, 'Enter a valid Pakistani mobile number');

export const idSchema = z.string().min(1).max(64);

export const localeSchema = z.enum(['en', 'ur']);

export const paginationSchema = z
  .object({
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export type PaginationInput = z.infer<typeof paginationSchema>;
