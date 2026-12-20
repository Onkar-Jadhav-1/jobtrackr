import { useCallback, useEffect, useState } from 'react';
import { getApplication } from '../api/applications.js';
import { getErrorMessage } from '../api/http.js';

/** Loads a single application by id and exposes loading / error / notFound state. */
export default function useApplication(id) {
  const [application, setApplication] = useState(null);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setError('');
    setNotFound(false);
    try {
      setApplication(await getApplication(id));
    } catch (err) {
      const status = err.response?.status;
      if (status === 404 || status === 400) setNotFound(true);
      else setError(getErrorMessage(err));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  return { application, error, notFound, reload: load };
}
