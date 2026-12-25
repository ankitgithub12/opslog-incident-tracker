import { Link } from 'react-router';
import { AuthLayout } from '../components/AuthLayout.jsx';
import { ProductPreview } from '../components/ProductPreview.jsx';

/** Opened from "Need help?" on the login pages. */
export function Help() {
  return (
    <AuthLayout
      title="Need help?"
      description="Answers to common login problems."
      pitch="Back to your incidents in a minute."
      detail="Most login problems have a quick fix."
      preview={<ProductPreview />}
      allowLoggedIn
    >
      <dl className="help">
        <dt>I forgot my password</dt>
        <dd>
          <Link to="/forgot-password">Ask for a reset link</Link>. It works once, for 30 minutes. If it doesn&apos;t
          arrive, look in your spam folder.
        </dd>
        <dt>Google says my email already has an account</dt>
        <dd>You signed up with a password, so log in with your email and that password.</dd>
        <dt>I signed up with Google and have no password</dt>
        <dd>Log in with Google. You can add a password from your profile.</dd>
        <dt>It says there were too many failed logins</dt>
        <dd>Wait 15 minutes, then try again.</dd>
      </dl>
      <p className="auth-switch">
        <Link to="/login">Back to log in</Link>
      </p>
    </AuthLayout>
  );
}
