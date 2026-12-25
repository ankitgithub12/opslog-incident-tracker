import { SEVERITIES } from '../constants.js';

export function SeverityBadge({ severity }) {
  return (
    <span className={`severity severity-${severity.toLowerCase()}`} title={SEVERITIES[severity]}>
      {severity}
    </span>
  );
}
