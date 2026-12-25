import { useFetch } from '../hooks/useFetch.js';
import { formatTime } from '../utils/format.js';

/** Who is on call now. Shows nothing if the schedule can't be loaded. */
export function OnCallCard() {
  const { data } = useFetch('/on-call?days=1');
  const shift = data?.shifts[0];
  if (!shift) return null;

  return (
    <div className="on-call">
      <span className="on-call-title">On-call now</span>
      <strong>{shift.user.name}</strong>
      <span>All services · Ends {formatTime(shift.endsAt)}</span>
    </div>
  );
}
