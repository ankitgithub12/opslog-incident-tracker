import { Link } from 'react-router';
import { Avatar } from '../components/Avatar.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useFetch } from '../hooks/useFetch.js';

export function Team() {
  const { data, error, reload } = useFetch('/users');

  return (
    <>
      <PageHeader title="Team" description="Everyone who can report, investigate and fix incidents." />
      {data ? (
        <ul className="panel people">
          {data.users.map(({ id, name, role }) => (
            <li key={id}>
              <Avatar name={name} />
              <div>
                <strong>{name}</strong>
                <span className="detail">{role === 'admin' ? 'Admin' : 'Engineer'}</span>
              </div>
              <Link to={`/incidents?status=unresolved&assignee=${id}`} aria-label={`Unresolved incidents for ${name}`}>
                Unresolved incidents
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <LoadStatus error={error} onRetry={reload} />
      )}
    </>
  );
}
