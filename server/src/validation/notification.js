import { z } from 'zod';

export const listNotificationsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const markAllReadSchema = z.object({
  until: z.iso.datetime('Send a date and time').transform((text) => new Date(text)),
});
