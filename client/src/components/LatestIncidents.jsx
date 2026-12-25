import { Link } from 'react-router';
import { formatDateTime, formatRelative } from '../utils/format.js';
import { SeverityBadge } from './SeverityBadge.jsx';
import { StatusBadge } from './StatusBadge.jsx';

export function LatestIncidents({ incidents }) {
  if (incidents.length === 0) return <p>No incidents were reported in this period.</p>;

  return (
    <ul className="latest">
      {incidents.map((incident) => (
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
