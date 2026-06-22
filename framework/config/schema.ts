import { z } from 'zod';

const booleanValue = z
  .enum(['true', 'false'])
  .default('false')
  .transform((value) => value === 'true');

const urlValue = z
  .string()
  .url()
  .transform((value) => new URL(value).toString());

export const rawConfigSchema = z
  .object({
    TEST_ENV: z.enum(['dev', 'test', 'staging']).default('test'),
    APP_ENV: z.string().default('test'),
    BASE_URL: urlValue,
    AUTH_ENABLED: booleanValue,
    API_ENABLED: booleanValue,
    API_BASE_URL: z.string().url().optional(),
    DB_ENABLED: booleanValue,
    DB_HOST: z.string().min(1).optional(),
    DB_PORT: z.coerce.number().int().min(1).max(65_535).default(3306),
    DB_USER: z.string().min(1).optional(),
    DB_PASSWORD: z.string().min(1).optional(),
    DB_NAME: z.string().min(1).optional(),
  })
  .superRefine((value, context) => {
    if (!value.DB_ENABLED) {
      return;
    }

    for (const key of ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'] as const) {
      if (!value[key]) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: [key],
          message: `${key} is required when DB_ENABLED=true`,
        });
      }
    }
  });
