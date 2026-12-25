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
  // 'unresolved' covers both open and investigating.
  status: z.enum([...STATUSES, 'unresolved'], 'Choose a valid status').optional(),
  severity: severity.optional(),
  service: objectId.optional(),
  assignee: objectId.optional(),
  q: z
    .string()
    .trim()
    .max(100, 'Use 100 characters or fewer')
    // MongoDB can't search for a null character.
    .refine((text) => !text.includes('\0'), 'Remove the unsupported character')
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(10),
});

export const changeStatusSchema = z
  .object({ status, rootCause: text(10, 2000).optional() })
  .refine((body) => body.status !== 'resolved' || body.rootCause, {
    path: ['rootCause'],
    message: 'Explain the root cause before resolving',
  });

// null removes the current assignee.
export const assignSchema = z.object({ assigneeId: objectId.nullable() });

export const commentSchema = z.object({
  message: z.string().trim().min(1, 'Write a comment first').max(2000, 'Use 2000 characters or fewer'),
});
