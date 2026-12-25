import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from './Logo.jsx';
import { ProductPreview } from './ProductPreview.jsx';

const README_URL = 'https://github.com/ankitgithub12/opslog-incident-tracker#run-it';

/** The shared frame for login and registration. Logged-in users are sent on to the app. */
export function AuthLayout({ title, description, children }) {
  const { user, loading, notice } = useAuth();
  const { state } = useLocation();

  if (loading) return <p className="page-status">Loading…</p>;
  if (user) return <Navigate to={state?.from ?? '/'} replace />;

  return (
    <div className="auth">
      <title>{`${title} | OpsLog`}</title>
      <aside className="auth-sign">
        <Logo />
        <div className="auth-story">
          <p className="auth-pitch">Every outage, from first report to root cause.</p>
          <p className="auth-detail">
            Record what broke, agree who is on it, and keep the reason it happened.
          </p>
          <ProductPreview />
        </div>
        <p className="auth-note">Built with MongoDB, Express, React and Node.js</p>
      </aside>
      <main className="auth-main">
        <div className="auth-form">
          <h1>{title}</h1>
          <p className="detail">{description}</p>
          {notice && (
            <p role="status" className="notice">
              {notice}
            </p>
          )}
          {children}
        </div>
        <p className="auth-note">
          Trying the demo? The logins are in the <a href={README_URL}>README</a>.
        </p>
      </main>
    </div>
  );
}
