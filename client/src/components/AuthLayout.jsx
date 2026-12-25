import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { Icon } from './Icon.jsx';
import { Logo } from './Logo.jsx';

const HELP_URL = 'https://github.com/ankitgithub12/opslog-incident-tracker#run-it';

/**
 * The shared frame for login, registration and password reset. Logged-in users are sent on to the app,
 * unless `allowLoggedIn` is set.
 * `pitch`, `detail` and `preview` fill the green panel. The certification, uptime, status and
 * security lines are sample text from the design, not facts about this project.
 */
export function AuthLayout({ title, description, pitch, detail, preview, wide = false, allowLoggedIn = false, children }) {
  const { user, loading, notice } = useAuth();
  const { state } = useLocation();

  if (loading) return <p className="page-status">Loading…</p>;
  if (user && !allowLoggedIn) return <Navigate to={state?.from ?? '/'} replace />;

  return (
    <div className="auth">
      <title>{`${title} | OpsLog`}</title>
      <aside className="auth-sign">
        <div className="auth-bar">
          <Logo />
          <span className="auth-tag">Incident Workspace</span>
        </div>
        <div className="auth-story">
          <p className="auth-pitch">{pitch}</p>
          <p className="auth-detail">{detail}</p>
          {preview}
        </div>
        <div className="auth-bar auth-trust">
          <span>
            <Icon name="verified" size={16} />
            SOC 2 Type II certified
          </span>
          <strong>99.99% Uptime SLA</strong>
        </div>
      </aside>
      <main className={wide ? 'auth-main auth-wide' : 'auth-main'}>
        <div className="auth-bar">
          <span className="auth-status">All systems operational</span>
          <a href={HELP_URL}>Need help?</a>
        </div>
        <div className="auth-form">
          <div>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
          {notice && (
            <p role="status" className="notice">
              {notice}
            </p>
          )}
          {children}
        </div>
        <p className="auth-security">
          <Icon name="shield" size={15} />
          Protected by enterprise SSO &amp; 256-bit TLS
        </p>
      </main>
    </div>
  );
}
