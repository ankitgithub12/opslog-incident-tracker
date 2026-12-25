import { STATUSES } from '../constants.js';
import { formatDateTime } from '../utils/format.js';

function describe({ type, from, to }) {
  if (type === 'created') return 'reported the incident';
  if (type === 'status_changed') return `moved it from ${STATUSES[from]} to ${STATUSES[to]}`;
  if (type === 'assigned') return to ? `assigned it to ${to}` : `removed ${from} as assignee`;
  return 'commented';
}

/** Everything that has happened to an incident, oldest first. */
export function Timeline({ entries }) {
  return (
    <ol className="timeline">
      {entries.map((entry) => (
        <li key={entry.id}>
          <div>
            <strong>{entry.actor?.name ?? 'Someone'}</strong> {describe(entry)}
          </div>
          <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
          {entry.message && <p className="comment">{entry.message}</p>}
        </li>
      ))}
    </ol>
  );
}
