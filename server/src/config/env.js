import { z } from 'zod';

const envSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1),
    JWT_SECRET: z.string().min(32),
    JWT_EXPIRES_IN: z.string().min(1).default('8h'),
    CLIENT_ORIGIN: z.url().default('http://localhost:5173'),
    // Google sign-in is off while these are empty.
    GOOGLE_CLIENT_ID: z.string().trim().optional(),
    GOOGLE_CLIENT_SECRET: z.string().trim().optional(),
    // Password reset emails are off while these are empty.
    BREVO_API_KEY: z.string().trim().optional(),
    BREVO_RESET_TEMPLATE_ID: z
      .string()
      .trim()
      .regex(/^\d*$/, 'Use the template number, such as 2')
      .transform(Number)
      .optional(),
  })
  .refine((env) => !env.GOOGLE_CLIENT_ID === !env.GOOGLE_CLIENT_SECRET, {
    path: ['GOOGLE_CLIENT_ID'],
    message: 'Set both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET, or neither',
  })
  .refine((env) => !env.BREVO_API_KEY === !env.BREVO_RESET_TEMPLATE_ID, {
    path: ['BREVO_API_KEY'],
    message: 'Set both BREVO_API_KEY and BREVO_RESET_TEMPLATE_ID, or neither',
  });

export function loadEnv(source = process.env) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map((issue) => `  ${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid environment settings (see .env.example):\n${problems.join('\n')}`);
  }
  return result.data;
}

export const env = loadEnv();
