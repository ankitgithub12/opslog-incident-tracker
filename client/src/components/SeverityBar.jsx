import { SEVERITIES } from '../constants.js';
import { SeverityBadge } from './SeverityBadge.jsx';

/** How unresolved incidents divide by severity. The labelled counts below repeat what the bar shows. */
export function SeverityBar({ counts }) {
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

  return (
    <>
      <p className="figure">{total}</p>
      <div className="severity-bar" aria-hidden="true">
        {Object.keys(SEVERITIES)
          .filter((severity) => counts[severity] > 0)
          .map((severity) => (
            <span
              key={severity}
              className={`severity-${severity.toLowerCase()}`}
              style={{ flexGrow: counts[severity] }}
              title={`${severity}: ${counts[severity]} of ${total}`}
            />
          ))}
      </div>
      <ul className="severity-counts">
        {Object.entries(SEVERITIES).map(([severity, meaning]) => (
          <li key={severity}>
            <SeverityBadge severity={severity} />
            <span className="count">{counts[severity]}</span>
            <span className="detail">{meaning}</span>
          </li>
        ))}
      </ul>
    </>
  );
}
