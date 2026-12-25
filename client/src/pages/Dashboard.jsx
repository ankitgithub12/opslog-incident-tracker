import { Link } from 'react-router';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { SEVERITIES } from '../constants.js';
import { useFetch } from '../hooks/useFetch.js';
import { formatDuration } from '../utils/format.js';

function Metrics({ openBySeverity, avgResolutionMinutes, topServices }) {
  return (
    <>
      <section aria-labelledby="open-heading">
        <h2 id="open-heading">Unresolved incidents</h2>
        <ul className="severity-counts">
          {Object.entries(SEVERITIES).map(([severity, meaning]) => (
            <li key={severity}>
              <span className="count">{openBySeverity[severity]}</span>
              <SeverityBadge severity={severity} />
              <span>{meaning}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="columns">
        <section aria-labelledby="time-heading">
          <h2 id="time-heading">Average time to fix</h2>
          <p className="figure">
            {avgResolutionMinutes === null ? 'No data yet' : formatDuration(avgResolutionMinutes)}
          </p>
          <p>Measured from the first report until the incident is resolved.</p>
        </section>
        <section aria-labelledby="services-heading">
          <h2 id="services-heading">Services with the most incidents</h2>
          {topServices.length === 0 ? (
            <p>Services appear here after their first incident.</p>
          ) : (
            <ol className="ranking">
              {topServices.map(({ serviceId, name, count }) => (
                <li key={serviceId}>
                  <Link to={`/incidents?service=${serviceId}`}>{name}</Link>
                  <span>{count}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

export function Dashboard() {
  const { data, error, reload } = useFetch('/dashboard');

  return (
    <>
      <title>Dashboard | OpsLog</title>
      <div className="page-heading">
        <h1>Dashboard</h1>
        <Link to="/incidents/new" className="button">
          Report an incident
        </Link>
      </div>
      {data ? <Metrics {...data} /> : <LoadStatus error={error} onRetry={reload} />}
    </>
  );
}
