import { useContext, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { LiveContext } from './liveContext.js';

/**
 * Loads `path` and loads it again when it or `refreshKey` changes, `reload` is called, or something
 * changes on the server. Earlier data stays on screen until the new data arrives.
 *
 * `hold(current, next)` can refuse an update that arrives by itself, such as while someone is typing.
 * `stale` is then true until `reload` is called.
 */
export function useFetch(path, refreshKey, { hold } = {}) {
  const changes = useContext(LiveContext);
  const [result, setResult] = useState({ data: null, error: null, stale: false });
  const [attempt, setAttempt] = useState(0);
  // Only the latest request may change the page, so a slow, older reply is ignored.
  const latest = useRef(0);
  const shown = useRef(null);
  const holdRef = useRef(hold);

  useEffect(() => {
    holdRef.current = hold;
  });

  useEffect(() => {
    const request = ++latest.current;
    const wanted = JSON.stringify([path, refreshKey, attempt]);
    // Nobody asked for this one. It only checks for changes to what is already on screen.
    const isUpdate = shown.current === wanted;

    api.get(path).then(
      (data) => {
        if (request !== latest.current) return;
        shown.current = wanted;
        setResult((current) =>
          isUpdate && current.data && holdRef.current?.(current.data, data)
            ? { ...current, stale: true }
            : { data, error: null, stale: false },
        );
      },
      (error) => {
        if (request !== latest.current) return;
        shown.current = wanted;
        setResult((current) => (isUpdate && current.data ? current : { data: null, error, stale: false }));
      },
    );
    return () => {
      latest.current += 1;
    };
  }, [path, refreshKey, attempt, changes]);

  return {
    ...result,
    reload: () => setAttempt((count) => count + 1),
    /** Like a state setter's function form: receives the current data and returns the new data. */
    setData: (update) => {
      // A load that started before this change would bring back the old version.
      latest.current += 1;
      setResult(({ data }) => ({ data: update(data), error: null, stale: false }));
    },
  };
}
