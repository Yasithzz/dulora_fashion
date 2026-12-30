import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Loads one API path. A late answer for an old path is ignored.
export function useLoad(path) {
  const [state, setState] = useState({ loading: true, data: null, error: null });
  const [round, setRound] = useState(0);

  useEffect(() => {
    let current = true;
    if (!path) {
      setState({ loading: false, data: null, error: null });
      return undefined;
    }
    setState((old) => ({ ...old, loading: true, error: null }));
    api(path).then(
      (data) => current && setState({ loading: false, data, error: null }),
      (error) => current && setState({ loading: false, data: null, error }),
    );
    return () => { current = false; };
  }, [path, round]);

  const reload = useCallback(() => setRound((n) => n + 1), []);
  return { ...state, reload };
}
