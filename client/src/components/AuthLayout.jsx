import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { Logo } from './Logo.jsx';
import { ProductPreview } from './ProductPreview.jsx';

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
        <Logo />
        <p className="auth-pitch">Every outage, from first report to root cause.</p>
        <p className="auth-detail">
          Record what broke, agree who is on it, and keep the reason it happened.
        </p>
        <ProductPreview />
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
