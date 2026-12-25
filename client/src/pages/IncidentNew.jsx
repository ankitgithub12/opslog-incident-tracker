import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SeverityBadge } from '../components/SeverityBadge.jsx';
import { SEVERITIES } from '../constants.js';
import { useFetch } from '../hooks/useFetch.js';
import { useSubmit } from '../hooks/useSubmit.js';

export function IncidentNew() {
  const navigate = useNavigate();
  const { data, error: loadError, reload } = useFetch('/services');
  const { submit, saving, error } = useSubmit(async (values) => {
    const { incident } = await api.post('/incidents', values);
    navigate(`/incidents/${incident.id}`);
  });

  if (!data) return <LoadStatus error={loadError} onRetry={reload} />;
  const services = data.services.filter((service) => service.isActive);

  return (
    <div className="narrow">
      <PageHeader
        title="Report an incident"
        description="Share what you know now. Details can be added as comments later."
      />
      {services.length === 0 && (
        <p className="notice">Ask an admin to add a service first. Every incident belongs to one.</p>
      )}
      <form onSubmit={submit} className="panel">
        <FormError error={error} />
        <FormField
          label="Title"
          name="title"
          required
          minLength={5}
          maxLength={120}
          hint="A short summary, such as “Card payments failing”"
          error={error?.fields?.title}
        />
        <FormField
          as="textarea"
          label="What is happening?"
          name="description"
          rows={5}
          required
          minLength={10}
          maxLength={2000}
          error={error?.fields?.description}
        />
        <FormField as="select" label="Service" name="service" required error={error?.fields?.service}>
          <option value="">Choose a service</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </FormField>
        <fieldset>
          <legend>Severity</legend>
          {Object.entries(SEVERITIES).map(([severity, meaning]) => (
            <label key={severity} className="radio option">
              <input type="radio" name="severity" value={severity} required />
              <SeverityBadge severity={severity} />
              {meaning}
            </label>
          ))}
          {error?.fields?.severity && <p className="field-error">{error.fields.severity}</p>}
        </fieldset>
        <button type="submit" disabled={saving}>
          Report incident
        </button>
      </form>
    </div>
  );
}
