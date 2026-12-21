import { useEffect, useRef, useState } from 'react';

const DRAG_PX = 5;

/**
 * Tab ARIA dengan navigasi panah. `items`: [{ id, label, icon? }]. Gaya pil seperti referensi Tab UI.
 * Bila tab tidak muat, barisnya bisa digeser: sentuh, drag mouse, roda mouse, atau panah keyboard.
 */
export default function Tabs({ items, value, onChange, label, variant = 'pill', idPrefix = 'tab' }) {
  const refs = useRef({});
  const bar = useRef(null);
  const drag = useRef(null);
  const moved = useRef(false);
  const [edge, setEdge] = useState({ scrollable: false, start: true, end: true });

  const measure = () => {
    const el = bar.current;
    if (!el) return;
    const scrollable = el.scrollWidth > el.clientWidth + 1;
    setEdge({ scrollable, start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  };

  useEffect(() => {
    measure();
    const el = bar.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [items.length]);

  useEffect(() => {
    const el = bar.current;
    const tab = refs.current[value];
    if (!el || !tab) return;
    const left = tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, left), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [value]);

  useEffect(() => {
    const el = bar.current;
    if (!el) return undefined;
    const wheel = (e) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, []);

  const down = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || !edge.scrollable) return;
    drag.current = { x: e.clientX, left: bar.current.scrollLeft, id: e.pointerId };
    moved.current = false;
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!moved.current && Math.abs(dx) < DRAG_PX) return;
    if (!moved.current) { moved.current = true; bar.current.setPointerCapture(e.pointerId); bar.current.classList.add('dragging'); }
    bar.current.scrollLeft = d.left - dx;
  };
  const up = () => { drag.current = null; bar.current?.classList.remove('dragging'); };
  const swallowClick = (e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } };

  const keyMove = (e, i) => {
    const keys = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: items.length - 1 - i };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = e.key === 'ArrowRight' || e.key === 'ArrowLeft' ? (i + keys[e.key] + items.length) % items.length : i + keys[e.key];
    onChange(items[next].id);
    refs.current[items[next].id]?.focus();
  };

  return (
    <div
      ref={bar} className={`tabbar ${variant}${edge.scrollable ? ' scrollable' : ''}${edge.scrollable && !edge.start ? ' fade-start' : ''}${edge.scrollable && !edge.end ? ' fade-end' : ''}`}
      role="tablist" aria-label={label} onScroll={measure} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={swallowClick}
    >
      {items.map((it, i) => (
        <button
          key={it.id}
          ref={(el) => { refs.current[it.id] = el; }}
          type="button"
          role="tab"
          id={`${idPrefix}-${it.id}`}
          aria-selected={value === it.id}
          aria-controls={`${idPrefix}-panel`}
          tabIndex={value === it.id ? 0 : -1}
          onClick={() => onChange(it.id)}
          onKeyDown={(e) => keyMove(e, i)}
        >
          {value === it.id ? <span className="tab-dot" aria-hidden="true" /> : null}
          {it.icon || null}
          <span>{it.label}</span>
        </button>
      ))}
    </div>
  );
}
