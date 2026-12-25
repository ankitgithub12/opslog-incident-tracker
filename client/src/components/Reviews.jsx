import { Link } from 'react-router';
import { incidentCode } from '../utils/format.js';
import { Avatar } from './Avatar.jsx';

const DAYS_TO_REVIEW = 3;

/** A root cause should be checked, and the incident closed, within three days of the fix. */
export function reviewState(resolvedAt, now = new Date()) {
  const due = new Date(resolvedAt);
  due.setDate(due.getDate() + DAYS_TO_REVIEW);
  if (due.toDateString() === now.toDateString()) return { label: 'Due today', tone: 'due' };
  return due < now ? { label: 'Overdue', tone: 'overdue' } : { label: 'Draft ready', tone: 'ready' };
}

/** Resolved incidents whose root cause is waiting to be checked. */
export function Reviews({ incidents }) {
  if (incidents.length === 0) return <p>Nothing is waiting for review.</p>;

  return (
    <ul className="reviews">
      {incidents.map(({ id, title, assignee, resolvedAt }) => {
        const { label, tone } = reviewState(resolvedAt);
        return (
          <li key={id}>
            <Avatar name={assignee?.name ?? '?'} />
            <div>
              <Link to={`/incidents/${id}`}>{title}</Link>
              <span className="detail">
                {incidentCode(id)} · Owner: {assignee?.name ?? 'Nobody'}
              </span>
            </div>
            <span className={`review review-${tone}`}>{label}</span>
          </li>
        );
      })}
    </ul>
  );
}
