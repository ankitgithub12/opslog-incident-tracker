const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDateTime = (value) => dateTime.format(new Date(value));

/** Turns minutes into the two largest useful units, such as "2 h 15 min". */
export function formatDuration(totalMinutes) {
  if (totalMinutes < 1) return 'Under a minute';

  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  return [days && `${days} d`, hours && `${hours} h`, !days && minutes && `${minutes} min`]
    .filter(Boolean)
    .join(' ');
}
