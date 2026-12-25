import { Incident } from '../models/Incident.js';
import { Rota } from '../models/Rota.js';
import { Service } from '../models/Service.js';
import { ShiftChange } from '../models/ShiftChange.js';
import { User } from '../models/User.js';
import { countUnread } from './notificationService.js';
import { currentDay } from './onCallService.js';

const SHOWN_ON_PAGES = [Incident, Service, User, Rota, ShiftChange];

/**
 * A cheap answer to "has anything changed?", which open pages ask every few seconds.
 * `version` is different after any change, and when the on-call shift changes over.
 */
export async function getUpdates(userId) {
  const [unread, ...newest] = await Promise.all([
    countUnread(userId),
    ...SHOWN_ON_PAGES.map((model) => model.findOne().sort({ updatedAt: -1 }).select('updatedAt').lean()),
  ]);
  const times = newest.map((record) => record?.updatedAt?.getTime() ?? 0);
  return { version: [currentDay(), ...times].join('-'), unread };
}
