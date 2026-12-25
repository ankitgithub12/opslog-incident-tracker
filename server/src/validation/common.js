import { z } from 'zod';

// Lowercased so that IDs can be compared as text.
export const objectId = z
  .string()
  .regex(/^[0-9a-f]{24}$/i, 'This is not a valid ID')
  .toLowerCase();

export const idParamsSchema = z.object({ id: objectId });
