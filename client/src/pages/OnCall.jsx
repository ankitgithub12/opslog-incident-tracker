import { Avatar } from '../components/Avatar.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDateTime } from '../utils/format.js';
import { onCallShifts } from '../utils/onCall.js';

export function OnCall() {
  const { data, error, reload } = useFetch('/users');

  return (
    <>
      <PageHeader
        title="On-call schedule"
        description="The team takes turns, one day each, in alphabetical order."
      />
      {data ? (
        <ol className="panel people">
          {onCallShifts(data.users, 7).map(({ user, startsAt, endsAt }, index) => (
            <li key={startsAt.getTime()}>
              <Avatar name={user.name} />
              <div>
                <strong>{user.name}</strong>
                <span className="detail">
                  {formatDateTime(startsAt)} to {formatDateTime(endsAt)}
                </span>
              </div>
              {index === 0 && <span className="pill">On call now</span>}
            </li>
          ))}
        </ol>
      ) : (
        <LoadStatus error={error} onRetry={reload} />
      )}
    </>
  );
}
