import { z } from 'zod';

export const objectId = z.string().regex(/^[0-9a-f]{24}$/i, 'This is not a valid ID');

export const idParamsSchema = z.object({ id: objectId });
