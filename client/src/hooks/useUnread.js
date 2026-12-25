import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useFetch } from './useFetch.js';

const CHECK_EVERY_MS = 30_000;

/** How many notifications are unread. Checked on every page change, every 30 seconds, and on return to the tab. */
export function useUnread() {
  const { key } = useLocation();
  const [checks, setChecks] = useState(0);
  const { data, reload } = useFetch('/notifications/unread-count', `${key} ${checks}`);

  useEffect(() => {
    // A hidden tab doesn't need checking, because returning to it checks straight away.
    const check = () => {
      if (document.visibilityState === 'visible') setChecks((count) => count + 1);
    };
    const timer = setInterval(check, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);

  return { unread: data?.unread ?? 0, reloadUnread: reload };
}
