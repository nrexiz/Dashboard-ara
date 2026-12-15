import { useCallback, useEffect, useRef, useState } from 'react';

const cache = new Map();

/** Buang cache (mis. setelah ganti server atau logout). */
export const clearAsyncCache = () => cache.clear();

/**
 * Jalankan fungsi async saat dependensi berubah.
 * - `cacheKey`: tampilkan hasil terakhir seketika lalu segarkan di latar (tanpa layar loading).
 * - `minMs`: tahan status loading supaya tidak berkedip; 0 secara bawaan supaya pindah halaman terasa cepat.
 */
export function useAsync(fn, deps, { minMs = 0, cacheKey } = {}) {
  const hit = cacheKey ? cache.get(cacheKey) : undefined;
  const [state, setState] = useState(hit !== undefined ? { status: 'ready', data: hit, error: null } : { status: 'loading', data: null, error: null });
  const run = useRef(0);
  const key = useRef(cacheKey);
  key.current = cacheKey;

  const execute = useCallback(async (silent = false) => {
    const id = ++run.current;
    const warm = key.current ? cache.has(key.current) : false;
    if (!silent && !warm) setState((s) => ({ ...s, status: 'loading', error: null }));
    const started = Date.now();
    try {
      const data = await fn();
      const wait = silent || warm ? 0 : Math.max(0, minMs - (Date.now() - started));
      if (wait) await new Promise((r) => setTimeout(r, wait));
      if (key.current) cache.set(key.current, data);
      if (id === run.current) setState({ status: 'ready', data, error: null });
      return data;
    } catch (error) {
      if (id === run.current) setState((s) => (warm && s.data ? s : { status: 'error', data: null, error }));
      return null;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    // Ganti kunci cache saat dependensi berubah: pakai data lama bila ada, kalau tidak tampil loading.
    const warm = key.current ? cache.get(key.current) : undefined;
    if (warm !== undefined) setState({ status: 'ready', data: warm, error: null });
    execute();
    return () => { run.current += 1; };
  }, [execute]);

  const setData = useCallback((data) => {
    if (key.current) cache.set(key.current, data);
    setState((s) => ({ ...s, status: 'ready', data }));
  }, []);
  return { ...state, reload: execute, setData };
}
