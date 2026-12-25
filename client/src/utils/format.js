const dateTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export const formatDateTime = (value) => dateTime.format(new Date(value));

const date = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });

export const formatDate = (value) => date.format(new Date(value));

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

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'narrow' });

/** How long ago something happened, such as "3h ago" or "yesterday". */
export function formatRelative(value, now = Date.now()) {
  const minutes = Math.floor((now - new Date(value)) / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return relative.format(-minutes, 'minute');
  if (minutes < 1440) return relative.format(-Math.floor(minutes / 60), 'hour');
  return relative.format(-Math.floor(minutes / 1440), 'day');
}

const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export const formatTime = (value) => time.format(new Date(value));

/** A short name for an incident, such as "INC-4F2A". Not guaranteed to be unique. */
export const incidentCode = (id) => `INC-${id.slice(-4).toUpperCase()}`;
