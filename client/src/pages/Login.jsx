import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { ProductPreview } from '../components/ProductPreview.jsx';
import { SsoButtons } from '../components/SsoButtons.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { checkForm, isEmail } from '../utils/checkForm.js';

export function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  const { submit, saving, error } = useSubmit((values, form) => {
    checkForm(form, values, [
      ['email', isEmail, 'Enter a valid work email address.'],
      ['password', Boolean, 'Enter your password to continue.'],
    ]);
    return login(values);
  });

  return (
    <AuthLayout
      title="Log in"
      description="Sign in to your team's incident workspace."
      pitch="Every outage, from first report to root cause."
      detail="Record what broke, agree who is on it, and keep the reason it happened."
      preview={<ProductPreview />}
    >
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
        <FormField
          label="Password"
          labelAction={
            <Link to="/forgot-password" state={state} className="link">
              Forgot password?
            </Link>
          }
          name="password"
          type="password"
          icon="lock"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          error={error?.fields?.password}
        />
        <FormError error={error} />
        <button type="submit" disabled={saving}>
          {saving ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <SsoButtons />
      <p className="auth-switch">
        New to the team?{' '}
        <Link to="/register" state={state}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
