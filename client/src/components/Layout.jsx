import { NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

/** The header and navigation around every logged-in page. */
export function Layout() {
  const { user, logout } = useAuth();

  return (
    <>
      <header className="topbar">
        <span className="wordmark">OpsLog</span>
        <nav aria-label="Main">
          <NavLink to="/" end>
            Dashboard
          </NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
          {user.role === 'admin' && <NavLink to="/services">Services</NavLink>}
        </nav>
        <div className="account">
          <span className="account-name">{user.name}</span>
          <span className="role">{user.role === 'admin' ? 'Admin' : 'Engineer'}</span>
          <button type="button" className="button-quiet" onClick={logout}>
            Log out
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
