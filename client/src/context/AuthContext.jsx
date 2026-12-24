import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, onSessionExpired, setToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True while a saved session is being checked, so login doesn't flash on refresh.
  const [loading, setLoading] = useState(() => getToken() !== null);
  // Explains on the login page why the user was sent there.
  const [notice, setNotice] = useState(null);

  useEffect(() => {
    onSessionExpired(() => {
      setUser(null);
      setNotice('Your session has expired. Please log in again.');
    });
    return () => onSessionExpired(null);
  }, []);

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
  }, []);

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
