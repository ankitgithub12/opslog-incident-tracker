import { z } from 'zod';
import { SEVERITIES, STATUSES } from '../constants.js';
import { objectId } from './common.js';

const MAX_PAGE_SIZE = 50;

const text = (min, max) =>
  z
    .string(`Enter at least ${min} characters`)
    .trim()
    .min(min, `Enter at least ${min} characters`)
    .max(max, `Use ${max} characters or fewer`);

const severity = z.enum(SEVERITIES, 'Choose a severity');
const status = z.enum(STATUSES, 'Choose a valid status');

// Unknown keys are dropped, so a client can't set the status or root cause here.
export const createIncidentSchema = z.object({
  title: text(5, 120),
  description: text(10, 2000),
  severity,
  service: z.string('Choose a service').pipe(objectId),
});

export const listIncidentsSchema = z.object({
  status: status.optional(),
  severity: severity.optional(),
  service: objectId.optional(),
  assignee: objectId.optional(),
  q: z.string().trim().max(100, 'Use 100 characters or fewer').optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(10),
});
