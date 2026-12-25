import { useState } from 'react';
import { api } from '../api/client.js';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { Icon } from '../components/Icon.jsx';
import { LoadStatus } from '../components/LoadStatus.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useSubmit } from '../hooks/useSubmit.js';

/** Used both to add a service and to edit one. */
function ServiceForm({ service, submitLabel, onSave, children }) {
  const { submit, saving, error } = useSubmit(async (values, form) => {
    await onSave(values);
    form.reset();
  });

  return (
    <form onSubmit={submit}>
      <FormError error={error} />
      <FormField
        label="Name"
        name="name"
        required
        minLength={2}
        maxLength={80}
        defaultValue={service?.name}
        error={error?.fields?.name}
      />
      <FormField
        label="Description"
        name="description"
        maxLength={500}
        defaultValue={service?.description}
        error={error?.fields?.description}
      />
      <div className="actions">
        <button type="submit" disabled={saving}>
          {submitLabel}
        </button>
        {children}
      </div>
    </form>
  );
}

function ServiceItem({ service, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const toggle = useSubmit(() => onUpdate(service.id, { isActive: !service.isActive }));

  if (editing) {
    return (
      <li>
        <ServiceForm
          service={service}
          submitLabel="Save changes"
          onSave={async (values) => {
            await onUpdate(service.id, values);
            setEditing(false);
          }}
        >
          <button type="button" className="button-outline" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </ServiceForm>
      </li>
    );
  }

  return (
    <li>
      <span className="service-icon">
        <Icon name="services" />
      </span>
      <div className="service-text">
        <strong>{service.name}</strong>
        {!service.isActive && <span className="inactive">Inactive</span>}
        {service.description && <span className="detail">{service.description}</span>}
        <FormError error={toggle.error} />
      </div>
      <form className="actions" onSubmit={toggle.submit}>
        <button
          type="button"
          className="button-outline"
          aria-label={`Edit ${service.name}`}
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <button
          type="submit"
          className="button-outline"
          aria-label={`${service.isActive ? 'Deactivate' : 'Activate'} ${service.name}`}
          disabled={toggle.saving}
        >
          {service.isActive ? 'Deactivate' : 'Activate'}
        </button>
      </form>
    </li>
  );
}

function ServiceManager() {
  const { data, error, reload } = useFetch('/services');

  if (!data) return <LoadStatus error={error} onRetry={reload} />;

  async function update(id, changes) {
    await api.patch(`/services/${id}`, changes);
    reload();
  }

  async function add(values) {
    await api.post('/services', values);
    reload();
  }

  return (
    <div className="incident-body">
      <section className="panel">
        {data.services.length === 0 ? (
          <p className="empty">No services yet. Add the first one so incidents can be reported.</p>
        ) : (
          <ul className="services">
            {data.services.map((service) => (
              <ServiceItem key={service.id} service={service} onUpdate={update} />
            ))}
          </ul>
        )}
      </section>
      <aside className="panel" aria-labelledby="add-heading">
        <h2 id="add-heading">Add a service</h2>
        <ServiceForm submitLabel="Add service" onSave={add} />
      </aside>
    </div>
  );
}

export function Services() {
  const { user } = useAuth();

  return (
    <>
      <PageHeader
        title="Services"
        description="Incidents are reported against a service. Deactivate one to stop new reports and keep its history."
      />
      {user.role === 'admin' ? (
        <ServiceManager />
      ) : (
        <p className="panel">Only admins can manage services.</p>
      )}
    </>
  );
}
