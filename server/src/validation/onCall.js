import { z } from 'zod';
import { MAX_DAYS } from '../services/onCallService.js';
import { objectId } from './common.js';

export const scheduleSchema = z.object({ days: z.coerce.number().int().min(1).max(MAX_DAYS).default(14) });

export const rotaSchema = z.object({
  members: z
    .array(objectId, 'Choose who takes turns')
    .min(1, 'Choose at least one person')
    .max(50, 'Choose 50 people or fewer')
    .refine((ids) => new Set(ids).size === ids.length, 'Each person can only be listed once'),
});

export const shiftParamsSchema = z.object({ day: z.coerce.number().int().min(0) });

// null goes back to the rota.
export const shiftSchema = z.object({ userId: objectId.nullable() });
