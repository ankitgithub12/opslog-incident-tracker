import { SEVERITIES } from '../constants.js';
import { SeverityBadge } from './SeverityBadge.jsx';

/** How unresolved incidents divide by severity. The labelled counts below repeat what the bar shows. */
export function SeverityBar({ unresolved: { total, bySeverity, services, assigned } }) {
  return (
    <>
      <div className="figure-line">
        <span className="figure">{total}</span>
        <span className="detail">
          active across {services} {services === 1 ? 'service' : 'services'}
        </span>
        <span className="detail">
          {assigned} assigned · {total - assigned} triaging
        </span>
      </div>
      <div className="severity-bar" aria-hidden="true">
        {Object.keys(SEVERITIES)
          .filter((severity) => bySeverity[severity] > 0)
          .map((severity) => (
            <span
              key={severity}
              className={`severity-${severity.toLowerCase()}`}
              style={{ flexGrow: bySeverity[severity] }}
              title={`${severity}: ${bySeverity[severity]} of ${total}`}
            />
          ))}
      </div>
      <ul className="severity-counts">
        {Object.entries(SEVERITIES).map(([severity, meaning]) => (
          <li key={severity}>
            <SeverityBadge severity={severity} />
            <span className="count">{bySeverity[severity]}</span>
            <span className="detail">{meaning}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
