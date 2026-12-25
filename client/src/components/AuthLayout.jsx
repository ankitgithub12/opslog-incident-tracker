import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

const STOPS = [
  { name: 'Open', detail: 'Someone reports what broke' },
  { name: 'Investigating', detail: 'An engineer picks it up' },
  { name: 'Resolved', detail: 'The root cause is written down' },
  { name: 'Closed', detail: 'The record is final' },
];

/** The shared frame for login and registration. Logged-in users are sent on to the app. */
export function AuthLayout({ title, children }) {
  const { user, loading, notice } = useAuth();
  const { state } = useLocation();

  if (loading) return <p className="page-status">Loading…</p>;
  if (user) return <Navigate to={state?.from ?? '/'} replace />;

  return (
    <div className="auth">
      <title>{`${title} | OpsLog`}</title>
      <aside className="auth-sign">
        <p className="wordmark">OpsLog</p>
        <p className="auth-pitch">Every outage, from first report to root cause.</p>
        <ol className="route">
          {STOPS.map(({ name, detail }) => (
            <li key={name}>
              <strong>{name}</strong>
              <span>{detail}</span>
            </li>
          ))}
        </ol>
      </aside>
      <main className="auth-main">
        <div className="auth-form">
          <h1>{title}</h1>
          {notice && (
            <p role="status" className="notice">
              {notice}
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
