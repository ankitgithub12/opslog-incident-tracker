import { useFetch } from '../hooks/useFetch.js';
import { formatTime } from '../utils/format.js';
import { onCallShifts } from '../utils/onCall.js';

/** Who is on call now. Shows nothing if the team can't be loaded. */
export function OnCallCard() {
  const { data } = useFetch('/users');
  const [shift] = onCallShifts(data?.users ?? [], 1);
  if (!shift) return null;

  return (
    <div className="on-call">
      <span className="on-call-title">On-call now</span>
      <strong>{shift.user.name}</strong>
      <span>All services · Ends {formatTime(shift.endsAt)}</span>
    </div>
  );
}
