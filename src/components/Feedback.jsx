import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';

export function Loader({ message, full = false }) {
  return (
    <div className={`loader${full ? ' full' : ''}`} role="status" aria-live="polite">
      <img src="/img/vermeil-idle.webp" alt="" width="96" height="96" />
      <div className="bar" aria-hidden="true" />
      <p className="muted">{message}</p>
    </div>
  );
}

export function Alert({ kind = 'bad', title, children, action }) {
  return (
    <div className={`alert ${kind}`} role={kind === 'bad' ? 'alert' : 'status'}>
      {title ? <strong>{title}</strong> : null}
      {children}
      {action}
    </div>
  );
}

export function EmptyState({ title, children, image = 'vermeil-wink', action }) {
  return (
    <div className="empty">
      <img src={`/img/${image}.webp`} alt="" width="96" height="96" />
      <h2>{title}</h2>
      <p className="muted">{children}</p>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry, text }) {
  const { t } = useI18n();
  return (
    <Alert kind="bad" action={onRetry ? <button type="button" className="btn tonal sm" onClick={onRetry}>{t('common.retry')}</button> : null}>
      {text(error)}
    </Alert>
  );
}

const ToastContext = createContext(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState('');
  const timer = useRef(null);
  const show = useCallback((text) => {
    setMsg(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(''), 4500);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" role="status">{msg ? <div className="toast">{msg}</div> : null}</div>
    </ToastContext.Provider>
  );
}
