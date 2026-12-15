import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';

export const TOAST_MS = 7000;
const MAX_VISIBLE = 4;

const ICONS = {
  success: 'm5 12.5 4.5 4.5L19 7.5',
  error: 'M12 7v6M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  info: 'M5 6h14v9H10l-4 3v-3H5z',
  delete: 'M5 7h14M10 7V5h4v2M8 7l1 12h6l1-12',
};

const ToastContext = createContext(() => {});

/**
 * `toast('teks')` atau `toast({ kind, title, body })`.
 * kind: success | error | info | delete. Hilang sendiri setelah 7 detik; berhenti saat disorot.
 */
export const useToast = () => useContext(ToastContext);

function ToastCard({ item, onClose }) {
  const { t } = useI18n();
  const timer = useRef(null);
  const left = useRef(TOAST_MS);
  const started = useRef(0);

  const start = useCallback(() => {
    started.current = Date.now();
    timer.current = setTimeout(() => onClose(item.id), left.current);
  }, [item.id, onClose]);
  const pause = useCallback(() => {
    clearTimeout(timer.current);
    left.current = Math.max(1000, left.current - (Date.now() - started.current));
  }, []);

  useEffect(() => { start(); return () => clearTimeout(timer.current); }, [start]);

  return (
    <div className={`toast-card ${item.kind}`} role={item.kind === 'error' ? 'alert' : 'status'} onMouseEnter={pause} onMouseLeave={start} onFocus={pause} onBlur={start}>
      <span className="toast-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ICONS[item.kind] || ICONS.info} /></svg>
      </span>
      <span className="toast-text">
        <strong>{item.title}</strong>
        {item.body ? <small>{item.body}</small> : null}
      </span>
      <button type="button" className="toast-x" aria-label={t('ui.toast.close')} onClick={() => onClose(item.id)}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      <span className="toast-bar" style={{ animationDuration: `${TOAST_MS}ms` }} aria-hidden="true" />
    </div>
  );
}

export function ToastProvider({ children }) {
  const { t } = useI18n();
  const [items, setItems] = useState([]);
  const seq = useRef(0);

  const close = useCallback((id) => setItems((list) => list.filter((x) => x.id !== id)), []);
  const show = useCallback((input) => {
    const o = typeof input === 'string' ? { body: input } : input || {};
    const kind = o.kind || 'info';
    seq.current += 1;
    const item = { id: seq.current, kind, title: o.title || (typeof input === 'string' ? input : ''), body: o.title ? o.body : '' };
    setItems((list) => [...list, item].slice(-MAX_VISIBLE));
  }, []);

  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <section className="toast-stack" aria-label={t('ui.toast.region')}>
        {items.map((it) => <ToastCard key={it.id} item={it} onClose={close} />)}
      </section>
    </ToastContext.Provider>
  );
}
