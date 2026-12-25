import { STATUSES } from '../constants.js';

export function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{STATUSES[status]}</span>;
}
