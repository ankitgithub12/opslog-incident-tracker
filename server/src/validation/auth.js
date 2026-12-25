import { z } from 'zod';

// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
const MAX_PASSWORD_BYTES = 72;

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

const newPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[^\p{L}\s]/u, 'Add a number or symbol')
  .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'This password is too long');

// Unknown keys such as `role` are dropped, so nobody can register as an admin.
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(80, 'Use 80 characters or fewer'),
  email,
  workspace: z
    .string()
    .trim()
    .min(2, 'Enter at least 2 characters')
    .max(80, 'Use 80 characters or fewer')
    .optional(),
  password: newPassword,
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({ token: z.string().min(1).max(200), password: newPassword });

export const googleSchema = z.object({ code: z.string('Sign in with Google first').min(1).max(2048) });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});
