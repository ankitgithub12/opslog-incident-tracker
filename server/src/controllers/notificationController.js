import * as notificationService from '../services/notificationService.js';

export async function listNotifications(req, res) {
  res.json(await notificationService.listNotifications(req.user.id, req.valid.query));
}

export async function countUnread(req, res) {
  res.json({ unread: await notificationService.countUnread(req.user.id) });
}

export async function markRead(req, res) {
  await notificationService.markRead(req.valid.params.id, req.user.id);
  res.json({ read: true });
}

export async function markAllRead(req, res) {
  await notificationService.markAllRead(req.user.id, req.valid.body.until);
  res.json({ read: true });
}
