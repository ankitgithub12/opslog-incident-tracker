import { z } from 'zod';
import { name, newPassword, workspace } from './auth.js';

// Unknown keys such as `role` and `email` are dropped, so neither can be changed here.
export const updateProfileSchema = z.object({
  name,
  // An empty team name removes it.
  workspace: z.union([z.string().trim().length(0), workspace]),
});

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1, 'Enter your current password').max(200), newPassword })
  .refine((body) => body.newPassword !== body.currentPassword, {
    path: ['newPassword'],
    message: 'Choose a password you are not using now',
  });
