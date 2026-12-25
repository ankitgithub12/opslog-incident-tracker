import { Link } from 'react-router';
import { LatestIncidents } from '../components/LatestIncidents.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ReportButton } from '../components/ReportButton.jsx';
import { SeverityBar } from '../components/SeverityBar.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDuration } from '../utils/format.js';

function TopServices({ services }) {
  if (services.length === 0) return <p>Services appear here after their first incident.</p>;
  const most = services[0].count;

  return (
    <ol className="ranking">
      {services.map(({ serviceId, name, count }) => (
        <li key={serviceId}>
          <Link to={`/incidents?service=${serviceId}`}>{name}</Link>
          <span className="count">{count}</span>
          <span className="bar" aria-hidden="true">
            <span style={{ width: `${(count / most) * 100}%` }} />
          </span>
        </li>
      ))}
    </ol>
  );
}

function Metrics({ openBySeverity, avgResolutionMinutes, topServices }) {
  return (
    <div className="dashboard">
      <section className="panel" aria-labelledby="open-heading">
        <h2 id="open-heading">Unresolved incidents</h2>
        <SeverityBar counts={openBySeverity} />
      </section>
      <section className="panel panel-accent" aria-labelledby="time-heading">
        <h2 id="time-heading">Average time to fix</h2>
        <p className="figure">
          {avgResolutionMinutes === null ? 'No data yet' : formatDuration(avgResolutionMinutes)}
        </p>
        <p>Measured from the first report until the incident is resolved.</p>
      </section>
      <section className="panel" aria-labelledby="latest-heading">
        <div className="panel-heading">
          <h2 id="latest-heading">Latest incidents</h2>
          <Link to="/incidents">View all</Link>
        </div>
        <LatestIncidents />
      </section>
      <section className="panel" aria-labelledby="services-heading">
        <h2 id="services-heading">Services with the most incidents</h2>
        <TopServices services={topServices} />
      </section>
    </div>
  );
}

export function Dashboard() {
  const { data, error, reload } = useFetch('/dashboard');

  return (
    <>
      <PageHeader title="Dashboard" description="What is broken now, and what keeps breaking.">
        <ReportButton />
      </PageHeader>
      {data ? <Metrics {...data} /> : <LoadStatus error={error} onRetry={reload} />}
    </>
  );
}
