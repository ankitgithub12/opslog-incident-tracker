import { Link } from 'react-router';
import { useFetch } from '../hooks/useFetch.js';
import { formatDateTime, formatRelative } from '../utils/format.js';
import { SeverityBadge } from './SeverityBadge.jsx';
import { StatusBadge } from './StatusBadge.jsx';

/** The five newest incidents. If they can't load, the rest of the dashboard still works. */
export function LatestIncidents() {
  const { data, error } = useFetch('/incidents?limit=5');

  if (error) return <p>The latest incidents couldn&apos;t be loaded.</p>;
  if (!data) return <p>Loading…</p>;
  if (data.items.length === 0) return <p>No incidents reported yet.</p>;

  return (
    <ul className="latest">
      {data.items.map((incident) => (
        <li key={incident.id}>
          <SeverityBadge severity={incident.severity} />
          <div>
            <Link to={`/incidents/${incident.id}`}>{incident.title}</Link>
            <span className="detail">
              {incident.service?.name},{' '}
              <time dateTime={incident.createdAt} title={formatDateTime(incident.createdAt)}>
                {formatRelative(incident.createdAt)}
              </time>
            </span>
          </div>
          <StatusBadge status={incident.status} />
        </li>
      ))}
    </ul>
  );
}
