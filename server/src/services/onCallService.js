import { Rota } from '../models/Rota.js';
import { ShiftChange } from '../models/ShiftChange.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { listUsers } from './authService.js';

const DAY = 24 * 60 * 60 * 1000;
// Shifts change at 12:30 UTC, which is 18:00 in India.
const HANDOVER = 12.5 * 60 * 60 * 1000;
export const MAX_DAYS = 28;

/** The number of the shift running now. Each shift lasts a day and is named by the day it starts. */
export const currentDay = (now = Date.now()) => Math.floor((now - HANDOVER) / DAY);

/** Until an admin chooses a rota, everyone takes turns in alphabetical order. */
async function getRota() {
  const rota = await Rota.findOne({ key: 'main' }).populate('members', 'name');
  const members = rota?.members.filter(Boolean) ?? [];
  if (members.length > 0) return { members, startDay: rota.startDay, isDefault: false };
  return { members: await listUsers(), startDay: 0, isDefault: true };
}

/** The current shift and the ones after it, `days` in all. */
export async function getSchedule(days) {
  const today = currentDay();
  const [{ members, startDay, isDefault }, changes] = await Promise.all([
    getRota(),
    ShiftChange.find({ day: { $gte: today, $lt: today + days }, user: { $ne: null } }).populate('user', 'name'),
  ]);
  const covers = new Map(changes.map(({ day, user }) => [day, user]));

  const shifts = Array.from({ length: days }, (_, index) => {
    const day = today + index;
    const cover = covers.get(day);
    const { id, name } = cover ?? members[(day - startDay) % members.length];
    const startsAt = new Date(day * DAY + HANDOVER);
    return {
      day,
      user: { id, name },
      isCover: Boolean(cover),
      startsAt,
      endsAt: new Date(startsAt.getTime() + DAY),
    };
  });
  return { shifts, members: members.map(({ id, name }) => ({ id, name })), isDefault };
}

async function assertUsersExist(ids, field) {
  if ((await User.countDocuments({ _id: { $in: ids } })) !== ids.length) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields', {
      [field]: 'Choose someone on the team',
    });
  }
}

/** The first member takes the current shift. */
export async function setRota(members) {
  await assertUsersExist(members, 'members');
  await Rota.findOneAndUpdate({ key: 'main' }, { members, startDay: currentDay() }, { upsert: true });
}

/** Puts one person on one shift, or goes back to the rota if `userId` is null. */
export async function setShift(day, userId) {
  const today = currentDay();
  if (day < today || day >= today + MAX_DAYS) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This shift is over or too far ahead to change');
  }
  if (userId) await assertUsersExist([userId], 'userId');
  await ShiftChange.findOneAndUpdate({ day }, { user: userId }, { upsert: true });
}
