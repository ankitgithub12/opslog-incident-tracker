import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

const FIELDS = [
  { path: 'actor', select: 'name' },
  { path: 'incident', select: 'title severity' },
];

/**
 * Tells each recipient once, leaving out whoever made the change. The change is already saved
 * by now, so a failure here is logged and must not make the request fail.
 */
async function send(type, incident, actorId, findRecipients, details) {
  try {
    const recipients = new Set((await findRecipients()).filter((id) => id && id !== actorId));
    await Notification.insertMany(
      [...recipients].map((recipient) => ({ recipient, type, actor: actorId, incident: incident.id, ...details })),
    );
  } catch (err) {
    console.error(`Could not send "${type}" notifications: ${err.message}`);
  }
}

const peopleOn = (incident) => [incident.reportedBy?.id, incident.assignee?.id];

/** A SEV1 blocks customers, so the whole team is told. */
export async function notifyReported(incident, actorId) {
  if (incident.severity !== 'SEV1') return;
  await send('reported', incident, actorId, async () => (await User.find().select('_id')).map(({ id }) => id));
}

export async function notifyAssigned(incident, previousAssigneeId, actorId) {
  await send('assigned', incident, actorId, () => [incident.assignee?.id]);
  await send('unassigned', incident, actorId, () => [previousAssigneeId]);
}

export const notifyStatusChanged = (incident, actorId) =>
  send('status_changed', incident, actorId, () => peopleOn(incident), { status: incident.status });

export const notifyCommented = (incident, actorId) => send('comment', incident, actorId, () => peopleOn(incident));

/** `asOf` is when the list was read, for marking only what has been shown as read. */
export async function listNotifications(recipient, { page, limit }) {
  const asOf = new Date();
  const [items, total] = await Promise.all([
    Notification.find({ recipient })
      .select('-recipient')
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(FIELDS),
    Notification.countDocuments({ recipient }),
  ]);
  return { items, page, limit, total, totalPages: Math.ceil(total / limit), asOf };
}

export const countUnread = (recipient) => Notification.countDocuments({ recipient, read: false });

/** Matching on the recipient means nobody can change someone else's notification. */
export async function markRead(id, recipient) {
  const { matchedCount } = await Notification.updateOne({ _id: id, recipient }, { read: true });
  if (!matchedCount) throw new AppError(404, 'NOT_FOUND', 'Notification not found');
}

/** Only marks those up to `until`, so one that arrives after the page loaded stays unread. */
export const markAllRead = (recipient, until) =>
  Notification.updateMany({ recipient, read: false, createdAt: { $lte: until } }, { read: true });
