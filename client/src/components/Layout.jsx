import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { LiveContext } from '../hooks/liveContext.js';
import { useLive } from '../hooks/useLive.js';
import { Avatar } from './Avatar.jsx';
import { Icon } from './Icon.jsx';
import { Logo } from './Logo.jsx';
import { OnCallCard } from './OnCallCard.jsx';
import { Tour } from './Tour.jsx';

/** How many incidents still need fixing. Checked again whenever the page changes. */
function UnresolvedCount() {
  const { key } = useLocation();
  const { data } = useFetch('/incidents?status=unresolved&limit=1', key);
  if (!data?.total) return null;

  return (
    <span className="nav-count">
      {data.total}
      <span className="visually-hidden"> unresolved</span>
    </span>
  );
}

/** The sidebar around every logged-in page. On phones the main links move to the bottom of the screen. */
export function Layout() {
  const { user, logout, finishTour } = useAuth();
  const { unread, changes, checkNow } = useLive();
  const [replayingTour, setReplayingTour] = useState(false);
  const role = user.role === 'admin' ? 'Admin' : 'Engineer';

  function closeTour() {
    setReplayingTour(false);
    if (!user.tourSeenAt) finishTour();
  }

  return (
    <LiveContext value={changes}>
      <div className="shell">
        <header className="sidebar">
          <Link to="/" className="home-link">
            <Logo />
          </Link>
          <NavLink to="/notifications" className="bell" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}>
            <Icon name="bell" size={22} />
            {unread > 0 && <span className="bell-count">{unread > 99 ? '99+' : unread}</span>}
          </NavLink>
          <nav aria-label="Main">
            <NavLink to="/" end>
              <Icon name="dashboard" />
              Dashboard
            </NavLink>
            <NavLink to="/incidents">
              <Icon name="incident" />
              Incidents{' '}
              <UnresolvedCount />
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/services">
                <Icon name="services" />
                Services
              </NavLink>
            )}
          </nav>
          <nav className="workspace-nav" aria-label="Workspace">
            <span className="nav-heading">Workspace</span>
            <Link to="/incidents?status=resolved">
              <Icon name="review" />
              Postmortems
            </Link>
            <NavLink to="/on-call">
              <Icon name="clock" />
              On-call schedule
            </NavLink>
            <NavLink to="/team">
              <Icon name="team" />
              Team
            </NavLink>
          </nav>
          <OnCallCard />
          <div className="account">
            <NavLink to="/profile" className="account-link" aria-label={`${user.name}, your profile`}>
              <Avatar name={user.name} />
              <span className="account-text">
                <span className="account-name">{user.name}</span>
                <span className="role">{user.workspace ? `${role} · ${user.workspace}` : role}</span>
              </span>
            </NavLink>
            <button type="button" className="button-quiet" onClick={logout}>
              <Icon name="logout" size={18} />
              Log out
            </button>
          </div>
        </header>
        <main className="page">
          <Outlet context={{ unread, checkNow, openTour: () => setReplayingTour(true) }} />
        </main>
        {(replayingTour || !user.tourSeenAt) && <Tour onClose={closeTour} />}
      </div>
    </LiveContext>
  );
}
