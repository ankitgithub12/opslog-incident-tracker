import { SEVERITIES, UNRESOLVED } from '../constants.js';
import { Incident } from '../models/Incident.js';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const TOP_SERVICES = 4;
const LATEST = 4;
const REVIEWS = 2;
const TREND_DAYS = 30;
const TREND_POINTS = 5;

const daysAgo = (days) => new Date(Date.now() - days * DAY);

/** What is broken now. Severities with no incidents are included as 0. */
async function summariseUnresolved() {
  const incidents = await Incident.find({ status: { $in: UNRESOLVED } })
    .select('severity service assignee')
    .lean();
  const bySeverity = Object.fromEntries(SEVERITIES.map((severity) => [severity, 0]));
  for (const { severity } of incidents) bySeverity[severity] += 1;

  return {
    total: incidents.length,
    bySeverity,
    services: new Set(incidents.map(({ service }) => String(service))).size,
    assigned: incidents.filter(({ assignee }) => assignee).length,
  };
}

/** Average time from report to fix, in whole minutes, or null for an empty list. */
function averageMinutes(incidents) {
  if (incidents.length === 0) return null;
  const total = incidents.reduce((sum, { createdAt, resolvedAt }) => sum + (resolvedAt - createdAt), 0);
  return Math.round(total / incidents.length / MINUTE);
}

/** How quickly incidents were fixed in the last 30 days, and in the 30 days before that. */
async function measureFixes() {
  const start = daysAgo(TREND_DAYS);
  const resolved = await Incident.find({ resolvedAt: { $gte: daysAgo(2 * TREND_DAYS) } })
    .select('createdAt resolvedAt')
    .sort({ resolvedAt: 1 })
    .lean();
  const recent = resolved.filter(({ resolvedAt }) => resolvedAt >= start);

  // Splits the 30 days into equal parts. Parts where nothing was fixed are left out.
  const partLength = (TREND_DAYS * DAY) / TREND_POINTS;
  const parts = Array.from({ length: TREND_POINTS }, () => []);
  for (const incident of recent) {
    const part = Math.floor((incident.resolvedAt - start) / partLength);
    parts[Math.min(part, TREND_POINTS - 1)].push(incident);
  }

  return {
    averageMinutes: averageMinutes(recent),
    previousAverageMinutes: averageMinutes(resolved.filter(({ resolvedAt }) => resolvedAt < start)),
    trend: parts.map(averageMinutes).filter((minutes) => minutes !== null),
    // Times, not daily totals, because a day starts at a different moment in each time zone.
    resolvedTimes: recent.map(({ resolvedAt }) => resolvedAt).filter((time) => time >= daysAgo(7)),
  };
}

/** The services with the most incidents of any status reported since `start`. */
function findTopServices(start) {
  return Incident.aggregate([
    { $match: { createdAt: { $gte: start } } },
    { $group: { _id: '$service', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: TOP_SERVICES },
    { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 'service' } },
    { $unwind: '$service' },
    { $project: { _id: 0, serviceId: '$_id', name: '$service.name', count: 1 } },
  ]);
}

function findLatest(start) {
  return Incident.find({ createdAt: { $gte: start } })
    .select('title severity status service createdAt')
    .sort({ createdAt: -1, _id: -1 })
    .limit(LATEST)
    .populate('service', 'name');
}

/** Resolved incidents wait here for someone to check the root cause and close them, oldest first. */
function findReviews() {
  return Incident.find({ status: 'resolved' })
    .select('title assignee resolvedAt')
    .sort({ resolvedAt: 1, _id: 1 })
    .limit(REVIEWS)
    .populate('assignee', 'name');
}

/** `days` limits the latest incidents and the top services. The other numbers have fixed periods. */
export async function getDashboard({ days }) {
  const start = daysAgo(days);
  const [unresolved, fixes, topServices, latest, reviews] = await Promise.all([
    summariseUnresolved(),
    measureFixes(),
    findTopServices(start),
    findLatest(start),
    findReviews(),
  ]);
  return { unresolved, fixes, topServices, latest, reviews };
}
