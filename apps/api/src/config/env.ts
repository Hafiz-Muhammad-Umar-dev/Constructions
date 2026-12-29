import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  APP_WEB_URL: z.string().default('http://localhost:3000'),
  SESSION_TTL_HOURS: z.coerce.number().int().positive().default(168),
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().positive().default(30),
  APP_SECRET: z.string().default('dev-secret-change-me'),
  EMAIL_FROM: z.string().default('no-reply@construction-marketplace.local'),
  EMAIL_PROVIDER: z.string().default('mock'),
  PAYMENT_PROVIDER: z.string().default('mock'),
  PAYMENT_WEBHOOK_SECRET: z.string().default('dev-webhook-secret'),
  VIDEO_PROVIDER: z.string().default('mock'),
  IDENTITY_VERIFIER: z.string().default('manual'),
  STORAGE_PROVIDER: z.string().default('local'),
  CRON_SECRET: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }
  return parsed.data;
}
