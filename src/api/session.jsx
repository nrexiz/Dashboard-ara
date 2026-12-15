import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, setCsrf, setUnauthorizedHandler } from './client.js';

const SessionContext = createContext(null);
const CHANNEL = 'ara-dashboard-session';

export function SessionProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', user: null, expired: false });
  const heartbeatMs = useRef(45_000);
  const active = useRef(false);

  const toAnon = useCallback((expired = false) => {
    setCsrf(null);
    setState({ status: 'anon', user: null, expired });
  }, []);

  const load = useCallback(async () => {
    try {
      const s = await api('/session');
      if (s.authenticated) {
        setCsrf(s.csrf);
        heartbeatMs.current = s.heartbeatIntervalMs || 45_000;
        setState({ status: 'authed', user: s.user, expired: false, supportUrl: s.supportUrl, expiresAt: s.expiresAt });
      } else toAnon(!!s.expired);
    } catch {
      toAnon(false);
    }
  }, [toAnon]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { setUnauthorizedHandler(() => toAnon(true)); }, [toAnon]);

  // Heartbeat: server menutup sesi bila tab tidak mengirim ping (tab/browser ditutup).
  useEffect(() => {
    if (state.status !== 'authed') return undefined;
    const mark = () => { active.current = true; };
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'];
    events.forEach((e) => window.addEventListener(e, mark, { passive: true, capture: true }));

    const ping = () => {
      const wasActive = active.current;
      active.current = false;
      api('/session/ping', { method: 'POST', body: { active: wasActive } }).catch(() => {});
    };
    const timer = setInterval(ping, heartbeatMs.current);
    const onVisible = () => { if (document.visibilityState === 'visible') ping(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      events.forEach((e) => window.removeEventListener(e, mark, { capture: true }));
    };
  }, [state.status]);

  // Logout di satu tab ikut mengeluarkan tab lain.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return undefined;
    const ch = new BroadcastChannel(CHANNEL);
    ch.onmessage = (e) => { if (e.data === 'logout') toAnon(false); };
    return () => ch.close();
  }, [toAnon]);

  const logout = useCallback(async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* sesi di server akan habis sendiri */ }
    try { const ch = new BroadcastChannel(CHANNEL); ch.postMessage('logout'); ch.close(); } catch { /* tidak didukung */ }
    toAnon(false);
  }, [toAnon]);

  const value = useMemo(() => ({ ...state, logout, reload: load }), [state, logout, load]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export const useSession = () => useContext(SessionContext);
