import { UNRESOLVED } from '../constants.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { canTransition } from './incidentWorkflow.js';
import { notifyAssigned, notifyCommented, notifyReported, notifyStatusChanged } from './notificationService.js';

// Only names are included, so email addresses stay private.
const SUMMARY_FIELDS = [
  { path: 'service', select: 'name isActive' },
  { path: 'reportedBy', select: 'name' },
  { path: 'assignee', select: 'name' },
];
const DETAIL_FIELDS = [...SUMMARY_FIELDS, { path: 'timeline.actor', select: 'name' }];

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function createIncident(data, actorId) {
  const service = await Service.findById(data.service);
  if (!service?.isActive) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields', {
      service: 'Choose an active service',
    });
  }

  const incident = await Incident.create({
    ...data,
    reportedBy: actorId,
    timeline: [{ type: 'created', actor: actorId }],
  });
  await incident.populate(DETAIL_FIELDS);
  await notifyReported(incident, actorId);
  return incident;
}

export async function getIncident(id) {
  const incident = await Incident.findById(id).populate(DETAIL_FIELDS);
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return incident;
}

export async function listIncidents({ q, page, limit, ...exactFilters }) {
  const filter = { ...exactFilters };
  if (filter.status === 'unresolved') filter.status = { $in: UNRESOLVED };
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };

  const [items, total] = await Promise.all([
    Incident.find(filter)
      .select('-timeline')
      // The ID settles ties, so an incident never appears on two pages.
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(SUMMARY_FIELDS),
    Incident.countDocuments(filter),
  ]);

  return { items, page, limit, total, totalPages: Math.ceil(total / limit) };
}

/**
 * Applies a change and its timeline entry in one write, but only if the incident still
 * matches `expected`. If someone else changed it first, nothing is saved.
 */
async function updateIfUnchanged(id, expected, changes, timelineEntry) {
  const incident = await Incident.findOneAndUpdate(
    { _id: id, ...expected },
    { $set: changes, $push: { timeline: timelineEntry } },
    { returnDocument: 'after', runValidators: true },
  ).populate(DETAIL_FIELDS);

  if (!incident) {
    throw new AppError(409, 'CONFLICT', 'Someone else just updated this incident. Check it and try again.');
  }
  return incident;
}

function assertNotClosed(incident) {
  if (incident.status === 'closed') {
    throw new AppError(409, 'CONFLICT', "This incident is closed and can't be changed");
  }
}

export async function changeStatus(id, { status, rootCause }, actorId) {
  const { status: from } = await getIncident(id);
  if (!canTransition(from, status)) {
    throw new AppError(409, 'INVALID_TRANSITION', `An incident can't go from ${from} to ${status}`);
  }

  const changes = { status };
  if (status === 'resolved') Object.assign(changes, { rootCause, resolvedAt: new Date() });

  const updated = await updateIfUnchanged(id, { status: from }, changes, {
    type: 'status_changed',
    actor: actorId,
    from,
    to: status,
  });
  await notifyStatusChanged(updated, actorId);
  return updated;
}

export async function assignIncident(id, assigneeId, actorId) {
  const incident = await getIncident(id);
  assertNotClosed(incident);

  const previous = incident.assignee;
  if ((previous?.id ?? null) === assigneeId) return incident;

  const next = assigneeId && (await User.findById(assigneeId));
  if (assigneeId && !next) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields', {
      assigneeId: 'Choose someone on the team',
    });
  }

  const updated = await updateIfUnchanged(
    id,
    { status: { $ne: 'closed' }, assignee: previous?.id ?? null },
    { assignee: assigneeId },
    { type: 'assigned', actor: actorId, from: previous?.name, to: next?.name },
  );
  await notifyAssigned(updated, previous?.id, actorId);
  return updated;
}

export async function addComment(id, message, actorId) {
  assertNotClosed(await getIncident(id));

  const updated = await updateIfUnchanged(
    id,
    { status: { $ne: 'closed' } },
    {},
    { type: 'comment', actor: actorId, message },
  );
  await notifyCommented(updated, actorId);
  return updated;
}
