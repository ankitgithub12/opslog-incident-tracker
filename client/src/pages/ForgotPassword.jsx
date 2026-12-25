import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { api } from '../api/client.js';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { Icon } from '../components/Icon.jsx';
import { ResetPreview } from '../components/ResetPreview.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { checkForm, isEmail } from '../utils/checkForm.js';

/** Moves focus to the result, so keyboard and screen reader users don't lose their place. */
const focus = (element) => element?.focus();

/** Asks the API to email a reset link. Until the API has that route, the form says it isn't available. */
export function ForgotPassword() {
  const { state } = useLocation();
  const [sentTo, setSentTo] = useState(null);
  const { submit, saving, error } = useSubmit(async (values, form) => {
    checkForm(form, values, [['email', isEmail, 'Enter a valid work email address.']]);
    const email = values.email.trim();
    try {
      await api.post('/auth/forgot-password', { email });
    } catch (err) {
      if (err.status === 404) throw new Error("Password reset isn't available yet.");
      throw err;
    }
    setSentTo(email);
  });

  return (
    <AuthLayout
      title={sentTo ? 'Check your email' : 'Forgot password?'}
      description={
        sentTo
          ? 'The link lets you choose a new password.'
          : "Enter your email and we'll send you a link to reset it."
      }
      pitch="Locked out? Get back to your incidents."
      detail="Reset your password by email. Your incidents, comments and timeline stay as they are."
      preview={<ResetPreview />}
    >
      {sentTo ? (
        <>
          <div className="reset-sent" tabIndex={-1} ref={focus}>
            <span className="feature-icon">
              <Icon name="mail" size={18} />
            </span>
            <p>
              If <strong>{sentTo}</strong> has an account, a reset link is on its way. If you can&apos;t find it, look in
              your spam folder.
            </p>
          </div>
          <button type="button" className="button-outline" onClick={() => setSentTo(null)}>
            Use a different email
          </button>
        </>
      ) : (
        <form onSubmit={submit} noValidate>
          <FormField
            label="Email"
            name="email"
            type="email"
            icon="mail"
            placeholder="name@company.com"
            autoComplete="email"
            required
            error={error?.fields?.email}
          />
          <FormError error={error} />
          <button type="submit" disabled={saving}>
            {saving ? 'Sending…' : 'Send reset link'}
          </button>
        </form>
      )}
      <p className="auth-switch">
        Remembered it?{' '}
        <Link to="/login" state={state}>
          Back to log in
        </Link>
      </p>
    </AuthLayout>
  );
}
