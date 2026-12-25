import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';

export function Register() {
  const { register } = useAuth();
  const { state } = useLocation();
  const { submit, saving, error } = useSubmit(register);

  return (
    <AuthLayout title="Create an account" description="Join your team's incident workspace.">
      <form onSubmit={submit}>
        <FormError error={error} />
        <FormField
          label="Name"
          name="name"
          icon="person"
          autoComplete="name"
          required
          minLength={2}
          maxLength={80}
          error={error?.fields?.name}
        />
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
          placeholder="Choose a password"
          autoComplete="new-password"
          required
          minLength={8}
          hint="At least 8 characters"
          error={error?.fields?.password}
        />
        <button type="submit" disabled={saving}>
          {saving ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login" state={state}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
