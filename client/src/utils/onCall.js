const DAY = 24 * 60 * 60 * 1000;
// Shifts change at 12:30 UTC, which is 18:00 in India.
const HANDOVER = 12.5 * 60 * 60 * 1000;

/**
 * The daily on-call rota: people take turns in the order given, one day each.
 * Returns the current shift and the ones after it, `count` in all.
 */
export function onCallShifts(users, count, now = Date.now()) {
  if (users.length === 0) return [];
  const current = Math.floor((now - HANDOVER) / DAY);

  return Array.from({ length: count }, (_, index) => {
    const day = current + index;
    const startsAt = new Date(day * DAY + HANDOVER);
    return { user: users[day % users.length], startsAt, endsAt: new Date(startsAt.getTime() + DAY) };
  });
}
