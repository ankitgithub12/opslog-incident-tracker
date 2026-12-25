import { useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { Avatar } from '../components/Avatar.jsx';
import { FormError } from '../components/FormError.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { STATUSES } from '../constants.js';
import { useFetch } from '../hooks/useFetch.js';
import { formatDateTime, formatRelative } from '../utils/format.js';

const MESSAGES = {
  reported: () => 'reported this incident',
  assigned: () => 'assigned this to you',
  unassigned: () => 'removed you as the assignee',
  status_changed: ({ status }) => `moved this to ${STATUSES[status]}`,
  comment: () => 'commented',
};

export function Notifications() {
  const { unread, reloadUnread } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [failure, setFailure] = useState(null);
  const page = Math.max(1, Number.parseInt(searchParams.get('page'), 10) || 1);
  // Loads again when the unread count changes, so new notifications appear by themselves.
  const { data, error, reload } = useFetch(`/notifications?page=${page}`, unread);

  async function markAllRead() {
    setFailure(null);
    try {
      // Anything that arrived after the list was loaded stays unread.
      await api.post('/notifications/read-all', { until: data.asOf });
      reloadUnread();
    } catch (err) {
      setFailure(err);
    }
  }

  // Following the link matters more than this, so if it fails the notification just stays unread.
  const markRead = ({ id, read }) => {
    if (!read) api.patch(`/notifications/${id}/read`).then(reloadUnread, () => {});
  };

  return (
    <>
      <PageHeader title="Notifications" description="Changes to incidents you reported or are assigned to, and every new SEV1.">
        {unread > 0 && data?.items.length > 0 && (
          <button type="button" className="button-outline" onClick={markAllRead}>
            Mark all as read
          </button>
        )}
      </PageHeader>
      <FormError error={failure} />
      {!data && <LoadStatus error={error} onRetry={reload} />}
      {data?.items.length === 0 && <p className="panel">You have no notifications yet.</p>}
      {data?.items.length > 0 && (
        <ul className="panel notifications">
          {data.items.map((item) => (
            <li key={item.id} className={item.read ? undefined : 'unread'}>
              <Avatar name={item.actor.name} />
              <div>
                <Link to={`/incidents/${item.incident.id}`} onClick={() => markRead(item)}>
                  {item.incident.title}
                </Link>
                <span className="detail">
                  {item.actor.name} {MESSAGES[item.type](item)},{' '}
                  <time dateTime={item.createdAt} title={formatDateTime(item.createdAt)}>
                    {formatRelative(item.createdAt)}
                  </time>
                </span>
              </div>
              <SeverityBadge severity={item.incident.severity} />
              {!item.read && <span className="visually-hidden">Unread</span>}
            </li>
          ))}
        </ul>
      )}
      {data && (
        <Pagination page={page} totalPages={data.totalPages} onChange={(next) => setSearchParams({ page: next })} />
      )}
    </>
  );
}
