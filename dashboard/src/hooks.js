import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Jalankan fungsi async saat dependensi berubah. `minMs` menahan status loading
 * sebentar supaya layar loading tidak berkedip pada koneksi cepat.
 */
export function useAsync(fn, deps, { minMs = 350 } = {}) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const run = useRef(0);

  const execute = useCallback(async (silent = false) => {
    const id = ++run.current;
    if (!silent) setState((s) => ({ ...s, status: 'loading', error: null }));
    const started = Date.now();
    try {
      const data = await fn();
      const wait = silent ? 0 : Math.max(0, minMs - (Date.now() - started));
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (id === run.current) setState({ status: 'ready', data, error: null });
      return data;
    } catch (error) {
      if (id === run.current) setState({ status: 'error', data: null, error });
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => { execute(); return () => { run.current += 1; }; }, [execute]);
  return { ...state, reload: execute, setData: (data) => setState((s) => ({ ...s, data })) };
}
