import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';

export function Login() {
  const { login } = useAuth();
  const { state } = useLocation();
  const { submit, saving, error } = useSubmit(login);

  return (
    <AuthLayout title="Log in" description="Open your team's incident workspace.">
      <form onSubmit={submit}>
        <FormError error={error} />
        <FormField
          label="Email"
          name="email"
          type="email"
          icon="mail"
          placeholder="name@example.com"
          autoComplete="email"
          required
          error={error?.fields?.email}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          icon="lock"
          placeholder="Enter your password"
          autoComplete="current-password"
          required
          error={error?.fields?.password}
        />
        <button type="submit" disabled={saving}>
          {saving ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <p className="auth-switch">
        New to the team?{' '}
        <Link to="/register" state={state}>
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
