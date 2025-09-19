import { z } from 'zod';

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).optional(),

  DATABASE_URL: z.string().url().optional(),
  DATABASE_URL_POSTGRES: z.string().optional(),

  POSTGRES_USER: z.string().optional(),
  POSTGRES_PASSWORD: z.string().optional(),
  POSTGRES_PASSWORD_ENCODED: z.string().optional(),

  LEAD_HANDLER_APP_PORT: z.coerce.number().int().positive().default(4001),
  LEAD_HANDLER_FRONTEND_PORT: z.coerce.number().int().positive().default(3001),

  VLASNYK_TOKEN: z.string().optional(),
  LEGKOKBBB_TOKEN: z.string().optional(),
  TAIPAN_TOKEN: z.string().optional(),
  ONION_TOKEN: z.string().optional(),
  LONDON_TOKEN: z.string().optional(),
  POOL_TOKEN: z.string().optional(),

  TELEGRAM_BOT_TOKEN: z.string().optional(),
  SMSCLUB_API_KEY: z.string().optional(),
  REACT_APP_PASSWORD: z.string().optional(),
  ROBOTNIK_URL: z.string().url().optional(),
});

export type EnvSchema = z.infer<typeof envSchema>;
