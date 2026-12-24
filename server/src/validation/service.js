import { z } from 'zod';

const name = z.string().trim().min(2, 'Enter at least 2 characters').max(80, 'Use 80 characters or fewer');
const description = z.string().trim().max(500, 'Use 500 characters or fewer');

export const createServiceSchema = z.object({ name, description: description.optional() });

export const updateServiceSchema = z
  .object({ name, description, isActive: z.boolean() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Send at least one field to change');
