import { Link, useSearchParams } from 'react-router';
import { Avatar } from '../components/Avatar.jsx';
import { FormField } from '../components/FormField.jsx';
import { Icon } from '../components/Icon.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { ReportButton } from '../components/ReportButton.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { SEVERITIES, STATUSES } from '../constants.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { formatDateTime, formatRelative } from '../utils/format.js';

const FILTERS = ['q', 'status', 'severity', 'service', 'assignee'];

/** Copies the known, non-empty settings from the page's URL into an API path. */
function toApiPath(params) {
  const query = new URLSearchParams();
  for (const name of [...FILTERS, 'page']) {
    if (params.get(name)) query.set(name, params.get(name));
  }
  return query.size > 0 ? `/incidents?${query}` : '/incidents';
}

function IncidentTable({ incidents }) {
  return (
    <table className="incidents">
      <thead>
        <tr>
          <th scope="col">Severity</th>
          <th scope="col">Incident</th>
          <th scope="col">Status</th>
          <th scope="col">Assigned to</th>
          <th scope="col">Reported</th>
        </tr>
      </thead>
      <tbody>
        {incidents.map((incident) => (
          <tr key={incident.id}>
            <td>
              <SeverityBadge severity={incident.severity} />
            </td>
            <td>
              <Link to={`/incidents/${incident.id}`}>{incident.title}</Link>
              <span className="detail">{incident.service?.name}</span>
            </td>
            <td>
              <StatusBadge status={incident.status} />
            </td>
            <td className="wide-only">
              {incident.assignee ? (
                <span className="person">
                  <Avatar name={incident.assignee.name} />
                  {incident.assignee.name}
                </span>
              ) : (
                <span className="detail">Nobody</span>
              )}
            </td>
            <td className="wide-only">
              <time dateTime={incident.createdAt} title={formatDateTime(incident.createdAt)}>
                {formatRelative(incident.createdAt)}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function IncidentList() {
  const { user } = useAuth();
  // Filters live in the URL, so refresh, Back and shared links all keep them.
  const [params, setParams] = useSearchParams();
  const { data, error, reload } = useFetch(toApiPath(params));
  const services = useFetch('/services').data?.services ?? [];
  const isFiltered = FILTERS.some((name) => params.get(name));

  function setParam(name, value) {
    const next = new URLSearchParams(params);
    // A different filter means different results, so start from page 1.
    next.delete('page');
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next);
  }

  function search(event) {
    event.preventDefault();
    setParam('q', new FormData(event.currentTarget).get('q').trim());
  }

  const select = (name, label, allLabel, options) => (
    <FormField
      as="select"
      label={label}
      value={params.get(name) ?? ''}
      onChange={(event) => setParam(name, event.target.value)}
    >
      <option value="">{allLabel}</option>
      {options.map(([value, text]) => (
        <option key={value} value={value}>
          {text}
        </option>
      ))}
    </FormField>
  );

  return (
    <>
      <PageHeader title="Incidents" description="Every outage your team has recorded.">
        <ReportButton />
      </PageHeader>

      <div className="panel filters">
        <form role="search" onSubmit={search}>
          <FormField
            key={params.get('q')}
            label="Search titles"
            type="search"
            name="q"
            maxLength={100}
            defaultValue={params.get('q') ?? ''}
          />
          <button type="submit" className="button-outline">
            <Icon name="search" />
            Search
          </button>
        </form>
        {select('status', 'Status', 'Any status', [['unresolved', 'Unresolved'], ...Object.entries(STATUSES)])}
        {select(
          'severity',
          'Severity',
          'Any severity',
          Object.keys(SEVERITIES).map((severity) => [severity, severity]),
        )}
        {select(
          'service',
          'Service',
          'Any service',
          services.map((service) => [service.id, service.name]),
        )}
        <label className="checkbox">
          <input
            type="checkbox"
            checked={params.get('assignee') === user.id}
            onChange={(event) => setParam('assignee', event.target.checked ? user.id : '')}
          />
          Assigned to me
        </label>
      </div>

      {(data || error) && (
        <div className="result-line">
          {data && (
            <span>
              {data.total} {data.total === 1 ? 'incident' : 'incidents'}
            </span>
          )}
          {/* Also the way out of a link with a filter or page number that isn't valid. */}
          {(isFiltered || params.has('page')) && <Link to="/incidents">Clear filters</Link>}
        </div>
      )}
      {!data && <LoadStatus error={error} onRetry={reload} />}
      {data?.items.length === 0 && (
        <p className="panel empty">
          {isFiltered || data.total > 0 ? 'No incidents match these filters.' : 'No incidents reported yet.'}
        </p>
      )}
      {data?.items.length > 0 && <IncidentTable incidents={data.items} />}
      {data && (
        <Pagination
          page={data.page}
          totalPages={data.totalPages}
          onChange={(page) => {
            const next = new URLSearchParams(params);
            next.set('page', page);
            setParams(next);
          }}
        />
      )}
    </>
  );
}
