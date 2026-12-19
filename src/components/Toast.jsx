import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '../i18n/index.jsx';

export const TOAST_MS = 7000;
const MAX_VISIBLE = 4;
const SWIPE_PX = 44;
const SWIPE_SPEED = 0.45;
const LEAVE_MS = 160;

const ICONS = {
  success: 'm5 12.5 4.5 4.5L19 7.5',
  error: 'M12 7v6M12 17h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  info: 'M5 6h14v9H10l-4 3v-3H5z',
  delete: 'M5 7h14M10 7V5h4v2M8 7l1 12h6l1-12',
  clock: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
};

export const ToastIcon = ({ kind }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICONS[kind] || ICONS.info} /></svg>
);

const ToastContext = createContext(() => {});
const SlotContext = createContext(null);

/**
 * `toast('teks')` atau `toast({ kind, title, body })`.
 * kind: success | error | info | delete. Hilang sendiri setelah 7 detik, berhenti saat disorot
 * atau digeser, dan bisa ditutup dengan menggeser kartu ke atas atau ke bawah.
 */
export const useToast = () => useContext(ToastContext);

/** Menaruh kartu di tumpukan toast tanpa ikut timer, geser, atau batas jumlah. */
export function StickyToast({ children }) {
  const slot = useContext(SlotContext);
  return slot ? createPortal(children, slot) : null;
}

function ToastCard({ item, onClose }) {
  const { t } = useI18n();
  const timer = useRef(null);
  const left = useRef(TOAST_MS);
  const started = useRef(0);
  const drag = useRef(null);
  const [dy, setDy] = useState(0);
  const [dragging, setDragging] = useState(false);

  const start = useCallback(() => {
    started.current = Date.now();
    timer.current = setTimeout(() => onClose(item.id), left.current);
  }, [item.id, onClose]);
  const pause = useCallback(() => {
    clearTimeout(timer.current);
    left.current = Math.max(1000, left.current - (Date.now() - started.current));
  }, []);

  useEffect(() => { start(); return () => clearTimeout(timer.current); }, [start]);

  const down = (e) => {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = { y0: e.clientY, t0: e.timeStamp, id: e.pointerId };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pause();
    setDragging(true);
  };
  const move = (e) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    setDy(e.clientY - drag.current.y0);
  };
  const up = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
    const dist = e.clientY - d.y0;
    const speed = Math.abs(dist) / Math.max(1, e.timeStamp - d.t0);
    if (Math.abs(dist) >= SWIPE_PX || (speed >= SWIPE_SPEED && Math.abs(dist) > 12)) {
      setDy(dist > 0 ? 160 : -160);
      setTimeout(() => onClose(item.id), LEAVE_MS);
    } else {
      setDy(0);
      start();
    }
  };

  const style = {
    transform: dy ? `translateY(${dy}px)` : undefined,
    opacity: dy ? Math.max(0.15, 1 - Math.abs(dy) / 140) : undefined,
    transition: dragging ? 'none' : `transform ${LEAVE_MS}ms var(--ease), opacity ${LEAVE_MS}ms`,
  };

  return (
    <div
      className={`toast-card swipe ${item.kind}`} style={style} role={item.kind === 'error' ? 'alert' : 'status'}
      onMouseEnter={pause} onMouseLeave={() => { if (!drag.current) start(); }} onFocus={pause} onBlur={start}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
    >
      <span className="toast-icon" aria-hidden="true"><ToastIcon kind={item.kind} /></span>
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
  const [slot, setSlot] = useState(null);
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
      <SlotContext.Provider value={slot}>
        {children}
        <section className="toast-stack" aria-label={t('ui.toast.region')}>
          {items.map((it) => <ToastCard key={it.id} item={it} onClose={close} />)}
          <div className="toast-sticky" ref={setSlot} />
        </section>
      </SlotContext.Provider>
    </ToastContext.Provider>
  );
}
