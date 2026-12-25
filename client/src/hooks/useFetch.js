import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

/**
 * Loads `path` and loads it again when it or `refreshKey` changes, or `reload` is called.
 * Earlier data stays on screen until the new data arrives.
 */
export function useFetch(path, refreshKey) {
  const [result, setResult] = useState({ data: null, error: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // Ignores a slow reply that arrives after a newer request has started.
    let ignore = false;
    api.get(path).then(
      (data) => !ignore && setResult({ data, error: null }),
      (error) => !ignore && setResult({ data: null, error }),
    );
    return () => {
      ignore = true;
    };
  }, [path, refreshKey, attempt]);

  return {
    ...result,
    reload: () => setAttempt((count) => count + 1),
    /** Like a state setter's function form: receives the current data and returns the new data. */
    setData: (update) => setResult(({ data }) => ({ data: update(data), error: null })),
  };
}
