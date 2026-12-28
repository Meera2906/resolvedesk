import { useCallback, useEffect, useState } from 'react';
import { listTickets } from '../services/api.js';

// `tickets` follows the filters; `all` is unfiltered and drives counts and insights.
export function useTickets(status, q, sort) {
  const [state, setState] = useState({ tickets: [], all: [], loading: true, error: '' });
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: '' }));
    const timer = setTimeout(async () => {
      try {
        const [tickets, all] = await Promise.all([
          listTickets({ status, q, sort }, controller.signal),
          listTickets({}, controller.signal),
        ]);
        if (!controller.signal.aborted) {
          setState({ tickets, all, loading: false, error: '' });
        }
      } catch (error) {
        if (!controller.signal.aborted && error.name !== 'AbortError') {
          setState((s) => ({ ...s, loading: false, error: error.message }));
        }
      }
    }, q ? 250 : 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [status, q, sort, version]);

  return { ...state, reload };
}
