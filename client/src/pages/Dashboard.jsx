import { useState } from 'react';
import { Link } from 'react-router';
import { Icon } from '../components/Icon.jsx';
import { LatestIncidents } from '../components/LatestIncidents.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { ReportButton } from '../components/ReportButton.jsx';
import { Reviews } from '../components/Reviews.jsx';
import { SeverityBar } from '../components/SeverityBar.jsx';
import { TrendLine } from '../components/TrendLine.jsx';
import { countByDay, WeekChart } from '../components/WeekChart.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDuration } from '../utils/format.js';

// Days, and the label for each.
const PERIODS = [
  [1, '24h'],
  [7, '7d'],
  [30, '30d'],
];

/** Chooses the period for the latest incidents and top services. The other cards state their own. */
function PeriodPicker({ days, onChange }) {
  return (
    <div className="periods" role="group" aria-label="Timeframe">
      {PERIODS.map(([value, label]) => (
        <button key={value} type="button" aria-pressed={value === days} onClick={() => onChange(value)}>
          {label}
        </button>
      ))}
    </div>
  );
}

function TopServices({ services }) {
  if (services.length === 0) return <p>No services were affected in this period.</p>;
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

/** Such as "18% faster", or null when there is nothing earlier to compare with. */
function describeChange(minutes, previousMinutes) {
  if (minutes === null || !previousMinutes) return null;
  const change = Math.round(((previousMinutes - minutes) / previousMinutes) * 100);
  if (change === 0) return 'No change';
  return `${Math.abs(change)}% ${change > 0 ? 'faster' : 'slower'}`;
}

function TimeToFix({ averageMinutes, previousAverageMinutes, trend }) {
  const change = describeChange(averageMinutes, previousAverageMinutes);

  return (
    <section className="panel panel-accent" aria-labelledby="time-heading">
      <div className="panel-heading">
        <h2 id="time-heading">Average time to fix</h2>
        <Icon name="clock" />
      </div>
      <div>
        <p className="figure">{averageMinutes === null ? 'No data yet' : formatDuration(averageMinutes)}</p>
        <p>Measured from the first report until the incident is resolved.</p>
      </div>
      <TrendLine values={trend} />
      <div className="panel-footer">
        Last 30 days
        {change && (
          <span className="pill" title="Compared with the 30 days before">
            {change}
          </span>
        )}
      </div>
    </section>
  );
}

function Metrics({ unresolved, fixes, topServices, latest, reviews }) {
  const week = countByDay(fixes.resolvedTimes);
  const resolvedThisWeek = week.reduce((sum, { count }) => sum + count, 0);

  return (
    <div className="dashboard">
      <section className="panel panel-unresolved" aria-labelledby="open-heading">
        <div className="panel-heading">
          <h2 id="open-heading">Unresolved incidents</h2>
          <span className="pill">Live queue</span>
        </div>
        <SeverityBar unresolved={unresolved} />
      </section>
      <TimeToFix {...fixes} />
      <section className="panel" aria-labelledby="latest-heading">
        <div className="panel-heading">
          <h2 id="latest-heading">Latest incidents</h2>
          <Link to="/incidents">View all</Link>
        </div>
        <LatestIncidents incidents={latest} />
      </section>
      <section className="panel panel-services" aria-labelledby="services-heading">
        <h2 id="services-heading">Top affected services</h2>
        <TopServices services={topServices} />
      </section>
      <section className="panel" aria-labelledby="reviews-heading">
        <div className="panel-heading">
          <h2 id="reviews-heading">Root cause reviews</h2>
          <Link to="/incidents?status=resolved">Open queue</Link>
        </div>
        <Reviews incidents={reviews} />
      </section>
      <section className="panel panel-week" aria-labelledby="week-heading">
        <div className="panel-heading">
          <h2 id="week-heading">7-day resolution</h2>
          <span className="pill">{resolvedThisWeek} resolved</span>
        </div>
        <WeekChart days={week} />
      </section>
    </div>
  );
}

export function Dashboard() {
  const [days, setDays] = useState(7);
  const { data, error, reload } = useFetch(`/dashboard?days=${days}`);
  const critical = data?.unresolved.bySeverity.SEV1;

  return (
    <>
      <PageHeader
        title="Dashboard"
        badge={critical > 0 && <span className="alert-pill">{critical} SEV1 active</span>}
        description="What is broken now, and what keeps breaking."
      >
        <PeriodPicker days={days} onChange={setDays} />
        <ReportButton />
      </PageHeader>
      {data ? <Metrics {...data} /> : <LoadStatus error={error} onRetry={reload} />}
    </>
  );
}
