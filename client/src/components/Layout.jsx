import { Link, NavLink, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar } from './Avatar.jsx';
import { Icon } from './Icon.jsx';
import { Logo } from './Logo.jsx';

/** The sidebar around every logged-in page. On phones the links move to the bottom of the screen. */
export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="shell">
      <header className="sidebar">
        <Link to="/" className="home-link">
          <Logo />
        </Link>
        <nav aria-label="Main">
          <NavLink to="/" end>
            <Icon name="dashboard" />
            Dashboard
          </NavLink>
          <NavLink to="/incidents">
            <Icon name="incident" />
            Incidents
          </NavLink>
          {user.role === 'admin' && (
            <NavLink to="/services">
              <Icon name="services" />
              Services
            </NavLink>
          )}
        </nav>
        <div className="account">
          <Avatar name={user.name} />
          <div className="account-text">
            <span className="account-name">{user.name}</span>
            <span className="role">{user.role === 'admin' ? 'Admin' : 'Engineer'}</span>
          </div>
          <button type="button" className="button-quiet" onClick={logout}>
            <Icon name="logout" />
            Log out
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </div>
  );
}
