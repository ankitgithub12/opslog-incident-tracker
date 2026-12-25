import { createContext, useContext, useEffect, useState } from 'react';
import {
  api,
  clearToken,
  getToken,
  onOtherTabSession,
  onSessionExpired,
  renewToken,
  setToken,
} from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while a saved session is being checked, so login doesn't flash on refresh.
  const [loading, setLoading] = useState(() => getToken() !== null);
  // Explains on the login page why the user was sent there.
  const [notice, setNotice] = useState(null);
  // Goes up when another tab logs in or out, to check the session again.
  const [sessionCheck, setSessionCheck] = useState(0);

  useEffect(() => {
    onSessionExpired(() => {
      setUser(null);
      setNotice('Your session has expired. Please log in again.');
    });
    return () => onSessionExpired(null);
  }, []);

  // Tabs share one token, so without this a tab could show one person and act as another.
  useEffect(
    () =>
      onOtherTabSession(() => {
        setUser(null);
        setNotice(null);
        setLoading(getToken() !== null);
        setSessionCheck((count) => count + 1);
      }),
    [],
  );

  useEffect(() => {
    if (!getToken()) return undefined;

    let ignore = false;
    api
      .get('/auth/me')
      .then((data) => {
        if (!ignore) setUser(data.user);
      })
      .catch((err) => {
        // A 401 is handled by onSessionExpired. Otherwise the token may still be good, so keep it.
        if (!ignore && err.status !== 401) setNotice(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [sessionCheck]);

  async function startSession(path, details) {
    // Without this, a wrong password could be mistaken for an expired session.
    clearToken();
    const data = await api.post(path, details);
    setToken(data.token);
    setNotice(null);
    setUser(data.user);
  }

  const value = {
    user,
    loading,
    notice,
    login: (details) => startSession('/auth/login', details),
    register: (details) => startSession('/auth/register', details),
    loginWithGoogle: (code) => startSession('/auth/google', { code }),
    updateProfile: async (details) => setUser((await api.patch('/profile', details)).user),
    // Every earlier token stops working, so this tab needs the new one.
    changePassword: (passwords) => renewToken(() => api.post('/profile/password', passwords)),
    finishTour: () => {
      setUser((current) => ({ ...current, tourSeenAt: new Date().toISOString() }));
      // If this fails, the tour just opens again next time.
      api.post('/profile/tour').catch(() => {});
    },
    logout: () => {
      clearToken();
      setNotice(null);
      setUser(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
