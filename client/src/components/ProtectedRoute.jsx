import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

/** Shows its child routes to logged-in users and sends everyone else to login. */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <p className="page-status">Loading…</p>;
  // Remember the page they wanted, so login can return them to it.
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
