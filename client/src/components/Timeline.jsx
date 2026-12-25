import { STATUSES } from '../constants.js';
import { formatDateTime } from '../utils/format.js';
import { Icon } from './Icon.jsx';

const ICONS = { created: 'incident', status_changed: 'move', assigned: 'person', comment: 'comment' };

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
        <li key={entry.id} className={`entry-${entry.type}`}>
          <span className="entry-icon">
            <Icon name={ICONS[entry.type]} />
          </span>
          <div>
            <strong>{entry.actor?.name ?? 'Someone'}</strong> {describe(entry)}{' '}
            <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
            {entry.message && <p className="comment">{entry.message}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
