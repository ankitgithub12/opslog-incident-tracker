import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';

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
  return incident.populate(DETAIL_FIELDS);
}

export async function getIncident(id) {
  const incident = await Incident.findById(id).populate(DETAIL_FIELDS);
  if (!incident) throw new AppError(404, 'NOT_FOUND', 'Incident not found');
  return incident;
}

export async function listIncidents({ q, page, limit, ...exactFilters }) {
  const filter = { ...exactFilters };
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
