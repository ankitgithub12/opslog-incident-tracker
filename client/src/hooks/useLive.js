import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { api } from '../api/client.js';

const CHECK_EVERY_MS = 5000;

/**
 * Asks the server every few seconds if anything has changed, and how many notifications are unread.
 * Also asks on every page change and on return to the tab. A hidden tab doesn't ask.
 */
export function useLive() {
  const { key } = useLocation();
  const [checks, setChecks] = useState(0);
  const [live, setLive] = useState({ version: null, unread: 0, changes: 0 });

  useEffect(() => {
    let stopped = false;
    let timer;

    // The next check is set only after a reply, so a slow server never gets a queue of them.
    async function check() {
      if (document.visibilityState === 'visible') {
        try {
          const { version, unread } = await api.get('/updates');
          if (stopped) return;
          setLive((current) => {
            if (current.version === version && current.unread === unread) return current;
            const isNew = current.version !== null && current.version !== version;
            return { version, unread, changes: current.changes + (isNew ? 1 : 0) };
          });
        } catch {
          // The page keeps what it has, and the next check may work.
        }
      }
      if (!stopped) timer = setTimeout(check, CHECK_EVERY_MS);
    }

    check();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [key, checks]);

  useEffect(() => {
    const checkNow = () => setChecks((count) => count + 1);
    document.addEventListener('visibilitychange', checkNow);
    return () => document.removeEventListener('visibilitychange', checkNow);
  }, []);

  return { unread: live.unread, changes: live.changes, checkNow: () => setChecks((count) => count + 1) };
}
