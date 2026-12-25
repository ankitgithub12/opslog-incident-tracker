import { Link, useLocation } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { FormError } from '../components/FormError.jsx';
import { FormField } from '../components/FormField.jsx';
import { SsoButtons } from '../components/SsoButtons.jsx';
import { WorkspacePreview } from '../components/WorkspacePreview.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSubmit } from '../hooks/useSubmit.js';
import { checkForm, isEmail } from '../utils/checkForm.js';

export function Register() {
  const { register } = useAuth();
  const { state } = useLocation();
  const { submit, saving, error } = useSubmit((values, form) => {
    checkForm(form, values, [
      ['name', Boolean, 'Enter your full name.'],
      ['email', isEmail, 'Enter a valid work email address.'],
      ['workspace', Boolean, 'Enter a name for your team workspace.'],
      ['password', () => values.password.length >= 8, 'Password must be at least 8 characters.'],
    ]);
    return register(values);
  });

  return (
    <AuthLayout
      title="Create account"
      description="Start tracking incidents with your engineering team."
      pitch="Bring your incident team onto one timeline."
      detail="Set up your workspace in under a minute—assign on-call owners, track SEV1s, and publish postmortems."
      preview={<WorkspacePreview />}
      wide
    >
      <form onSubmit={submit} noValidate>
        <FormField
          label="Full name"
          name="name"
          icon="person"
          placeholder="Asha Rao"
          autoComplete="name"
          required
          maxLength={80}
          error={error?.fields?.name}
        />
        <FormField
          label="Work email"
          name="email"
          type="email"
          icon="mail"
          placeholder="asha@company.com"
          autoComplete="email"
          required
          error={error?.fields?.email}
        />
        <FormField
          label="Workspace name"
          name="workspace"
          icon="workspace"
          placeholder="Payments Platform"
          autoComplete="organization"
          required
          maxLength={80}
          error={error?.fields?.workspace}
        />
        <FormField
          label="Password"
          name="password"
          type="password"
          icon="lock"
          placeholder="Minimum 8 characters"
          autoComplete="new-password"
          required
          hint="Use 8+ characters with a number or symbol."
          error={error?.fields?.password}
        />
        <FormError error={error} />
        <button type="submit" disabled={saving}>
          {saving ? 'Creating workspace…' : 'Create account'}
        </button>
      </form>
      <SsoButtons />
      <p className="auth-switch">
        Already have an account?{' '}
        <Link to="/login" state={state}>
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}
