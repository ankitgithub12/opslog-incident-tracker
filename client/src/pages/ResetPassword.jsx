import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { api } from '../api/client.js';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { ResetPreview } from '../components/ResetPreview.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { checkForm } from '../utils/checkForm.js';

/** Moves focus to the result, so keyboard and screen reader users don't lose their place. */
const focus = (element) => element?.focus();

/** Opened from the link in the reset email. */
export function ResetPassword() {
  const { logout } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [changed, setChanged] = useState(false);
  const { submit, saving, error } = useSubmit(async ({ password, repeat }, form) => {
    checkForm(form, { password, repeat }, [
      ['password', () => password.length >= 8, 'Password must be at least 8 characters.'],
      ['repeat', () => repeat === password, "The passwords don't match."],
    ]);
    await api.post('/auth/reset-password', { token, password });
    // The change ends every session, including any in this browser.
    logout();
    setChanged(true);
  });

  const linkIsBad = !token || error?.code === 'INVALID_LINK';
  let title = 'Choose a new password';
  let description = "You'll use it the next time you log in.";
  if (changed) {
    title = 'Password changed';
    description = 'Log in with your new password.';
  } else if (linkIsBad) {
    title = "This link doesn't work";
    description = 'Links work once and expire after 30 minutes.';
  }

  return (
    <AuthLayout
      title={title}
      description={description}
      pitch="Locked out? Get back to your incidents."
      detail="Reset your password by email. Your incidents, comments and timeline stay as they are."
      preview={<ResetPreview />}
      allowLoggedIn
    >
      {changed && (
        <Link to="/login" className="button" ref={focus}>
          Log in
        </Link>
      )}
      {!changed && linkIsBad && (
        <Link to="/forgot-password" className="button" ref={focus}>
          Get a new link
        </Link>
      )}
      {!changed && !linkIsBad && (
        <form onSubmit={submit} noValidate>
          <FormField
            label="New password"
            name="password"
            type="password"
            icon="lock"
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            required
            hint="Use 8+ characters with a number or symbol."
            error={error?.fields?.password}
          />
          <FormField
            label="Repeat new password"
            name="repeat"
            type="password"
            icon="lock"
            placeholder="Type it again"
            autoComplete="new-password"
            required
          />
          <FormError error={error} />
          <button type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save new password'}
          </button>
        </form>
      )}
      {!changed && (
        <p className="auth-switch">
          Remembered it? <Link to="/login">Back to log in</Link>
        </p>
      )}
    </AuthLayout>
  );
}
