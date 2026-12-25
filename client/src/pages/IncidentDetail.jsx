import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../api/client.js';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { Icon } from '../components/Icon.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { StatusActions } from '../components/StatusActions.jsx';
import { StatusRoute } from '../components/StatusRoute.jsx';
import { Timeline } from '../components/Timeline.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSubmit } from '../hooks/useSubmit.js';
import { formatDateTime, formatDuration } from '../utils/format.js';

const MS_PER_MINUTE = 60_000;

function AssigneeForm({ assignee, onAssign }) {
  const users = useFetch('/users').data?.users;
  const { submit, saving, error } = useSubmit(({ assigneeId }) => onAssign(assigneeId || null));

  if (!users) return <p>Assigned to {assignee?.name ?? 'nobody'}</p>;

  return (
    <form onSubmit={submit}>
      <FormError error={error} />
      <FormField
        as="select"
        label="Assigned to"
        name="assigneeId"
        defaultValue={assignee?.id ?? ''}
        error={error?.fields?.assigneeId}
      >
        <option value="">Nobody</option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </FormField>
      <button type="submit" className="button-outline" disabled={saving}>
        Save assignee
      </button>
    </form>
  );
}

/** `onComment` returns whether the comment was saved, so a failed one isn't cleared. */
function CommentForm({ onComment }) {
  const { submit, saving, error } = useSubmit(async ({ message }, form) => {
    if (await onComment(message)) form.reset();
  });

  return (
    <form onSubmit={submit}>
      <FormError error={error} />
      <FormField
        as="textarea"
        label="Add a comment"
        name="message"
        rows={3}
        required
        maxLength={2000}
        error={error?.fields?.message}
      />
      <button type="submit" className="button-outline" disabled={saving}>
        Add comment
      </button>
    </form>
  );
}

/** Replies can arrive out of order, so keep whichever version is newer. */
const newest = (current, incoming) =>
  current?.incident.updatedAt > incoming.incident.updatedAt ? current : incoming;

export function IncidentDetail() {
  const { id } = useParams();
  // The key starts afresh for each incident, so one never shows under another's address.
  return <IncidentView key={id} id={id} />;
}

function IncidentView({ id }) {
  const path = `/incidents/${id}`;
  const article = useRef(null);
  // Moving to another status replaces the forms, so that waits while one has text in it.
  const { data, error, stale, reload, setData } = useFetch(path, undefined, {
    hold: (current, next) =>
      current.incident.status !== next.incident.status &&
      [...(article.current?.querySelectorAll('textarea') ?? [])].some(({ value }) => value.trim()),
  });
  const [conflict, setConflict] = useState(null);
  // Text from a refused form, which may disappear when the latest version loads.
  const [unsavedText, setUnsavedText] = useState(null);

  if (!data) return <LoadStatus error={error} onRetry={reload} />;
  const { incident } = data;
  const isClosed = incident.status === 'closed';

  /** Saves a change. If someone else got there first, says so, loads their version and keeps `text`. */
  async function save(request, text = null) {
    setConflict(null);
    setUnsavedText(null);
    try {
      const saved = await request;
      setData((current) => newest(current, saved));
      return true;
    } catch (err) {
      if (err.status !== 409) throw err;
      setConflict(err.message);
      setUnsavedText(text);
      reload();
      return false;
    }
  }

  return (
    <article ref={article}>
      <title>{`${incident.title} | OpsLog`}</title>
      <Link to="/incidents" className="back-link">
        <Icon name="back" />
        All incidents
      </Link>
      <header className="panel incident-header">
        <div className="incident-heading">
          <SeverityBadge severity={incident.severity} />
          <h1>{incident.title}</h1>
        </div>
        <p className="detail">
          {incident.service?.name}, reported by {incident.reportedBy?.name ?? 'someone'} on{' '}
          {formatDateTime(incident.createdAt)}
        </p>
        <StatusRoute status={incident.status} />
      </header>
      {stale && (
        <div role="status" className="notice">
          Someone changed this incident&apos;s status while you were typing. Copy your text if you still need it, then{' '}
          <button type="button" className="link" onClick={reload}>
            show the latest version
          </button>
          .
        </div>
      )}
      {conflict && (
        <div role="alert" className="notice">
          {conflict}
          {unsavedText && (
            <>
              {' '}
              What you typed wasn&apos;t saved. Copy it if you still need it.
              <p className="comment">{unsavedText}</p>
            </>
          )}
        </div>
      )}

      <div className="incident-body">
        <div>
          <section className="panel">
            <h2>What is happening</h2>
            <p className="prose">{incident.description}</p>
          </section>
          {incident.rootCause && (
            <section className="panel">
              <h2>Root cause</h2>
              <p className="prose">{incident.rootCause}</p>
              {incident.resolvedAt && (
                <p className="time-to-fix">
                  Time to fix:{' '}
                  {formatDuration(
                    Math.round(
                      (new Date(incident.resolvedAt) - new Date(incident.createdAt)) / MS_PER_MINUTE,
                    ),
                  )}
                </p>
              )}
            </section>
          )}
          <section className="panel">
            <h2>Timeline</h2>
            <Timeline entries={incident.timeline} />
            {!isClosed && (
              <CommentForm
                onComment={(message) => save(api.post(`${path}/comments`, { message }), message)}
              />
            )}
          </section>
        </div>

        <aside className="panel" aria-label="Manage incident">
          {isClosed ? (
            <p>
              This incident is closed. It was assigned to {incident.assignee?.name ?? 'nobody'}.
            </p>
          ) : (
            <>
              <StatusActions
                key={incident.status}
                status={incident.status}
                onChange={(body) => save(api.patch(`${path}/status`, body), body.rootCause)}
              />
              <AssigneeForm
                key={incident.assignee?.id}
                assignee={incident.assignee}
                onAssign={(assigneeId) => save(api.patch(`${path}/assignee`, { assigneeId }))}
              />
            </>
          )}
        </aside>
      </div>
    </article>
  );
}
