import { useState } from 'react';

/**
 * Runs a form's action, tracking whether it is saving and any error it throws.
 * The action receives the form's values as a plain object, and the form itself.
 */
export function useSubmit(action) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setSaving(true);
    setError(null);
    try {
      await action(values, form);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return { submit, saving, error };
}
