import { SEVERITIES } from '../constants.js';
import { Incident } from '../models/Incident.js';

const MS_PER_MINUTE = 60_000;
const TOP_SERVICES = 5;

/** Counts unresolved incidents. Severities with none are included as 0. */
async function countOpenBySeverity() {
  const groups = await Incident.aggregate([
    { $match: { status: { $in: ['open', 'investigating'] } } },
    { $group: { _id: '$severity', count: { $sum: 1 } } },
  ]);
  const counts = Object.fromEntries(SEVERITIES.map((severity) => [severity, 0]));
  for (const { _id, count } of groups) counts[_id] = count;
  return counts;
}

/** Average time from report to fix, in whole minutes, or null if nothing has been resolved. */
async function averageResolutionMinutes() {
  const [result] = await Incident.aggregate([
    { $match: { resolvedAt: { $ne: null } } },
    // Subtracting dates gives milliseconds.
    { $group: { _id: null, average: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
  ]);
  return result ? Math.round(result.average / MS_PER_MINUTE) : null;
}

/** The services with the most incidents of any status. */
function findTopServices() {
  return Incident.aggregate([
    { $group: { _id: '$service', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: TOP_SERVICES },
    { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
    { $unwind: '$service' },
    { $project: { _id: 0, serviceId: '$_id', name: '$service.name', count: 1 } },
  ]);
}

export async function getDashboard() {
  const [openBySeverity, avgResolutionMinutes, topServices] = await Promise.all([
    countOpenBySeverity(),
    averageResolutionMinutes(),
    findTopServices(),
  ]);
  return { openBySeverity, avgResolutionMinutes, topServices };
}
