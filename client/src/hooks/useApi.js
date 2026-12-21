// Loads data from a GET endpoint and tracks loading / error state.
// Returns { data, error, loading, reload, setData }. "reload" fetches again; "setData" lets a
// page update its copy locally (e.g. one complaint after a status change).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true; // ignore answers that arrive after the page was left
    setLoading(true);
    setError(null);
    api
      .get(path)
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [path, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  return { data, error, loading, reload, setData };
}
