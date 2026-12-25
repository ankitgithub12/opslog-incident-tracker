import { useSubmit } from '../hooks/useSubmit.js';
import { FormError } from './FormError.jsx';
import { FormField } from './FormField.jsx';

const NEXT_STEP = {
  open: { status: 'investigating', label: 'Start investigating' },
  investigating: { status: 'resolved', label: 'Resolve incident' },
  resolved: { status: 'closed', label: 'Close incident' },
};

/** The button for an incident's next step. Resolving also asks for the root cause. */
export function StatusActions({ status, onChange }) {
  const next = NEXT_STEP[status];
  const { submit, saving, error } = useSubmit((values) => onChange({ status: next.status, ...values }));

  if (!next) return null;

  return (
    <form onSubmit={submit}>
      <FormError error={error} />
      {next.status === 'resolved' && (
        <FormField
          as="textarea"
          label="Root cause"
          name="rootCause"
          rows={3}
          required
          minLength={10}
          maxLength={2000}
          hint="What went wrong, and what fixed it?"
          error={error?.fields?.rootCause}
        />
      )}
      {next.status === 'closed' && <p>Closing is final. Nobody can change the incident afterwards.</p>}
      <button type="submit" disabled={saving}>
        {next.label}
      </button>
    </form>
  );
}
