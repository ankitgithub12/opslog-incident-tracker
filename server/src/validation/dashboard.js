import { z } from 'zod';

export const dashboardSchema = z.object({
  days: z
    .enum(['1', '7', '30'], 'Choose 1, 7 or 30 days')
    .default('7')
    .transform(Number),
});
