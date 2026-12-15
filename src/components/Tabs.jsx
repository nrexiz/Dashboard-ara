import { useRef } from 'react';

/** Tab ARIA dengan navigasi panah. `items`: [{ id, label, icon? }]. Gaya pil seperti referensi Tab UI. */
export default function Tabs({ items, value, onChange, label, variant = 'pill', idPrefix = 'tab' }) {
  const refs = useRef({});
  const move = (e, i) => {
    const keys = { ArrowRight: 1, ArrowLeft: -1, Home: -i, End: items.length - 1 - i };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = e.key === 'ArrowRight' || e.key === 'ArrowLeft' ? (i + keys[e.key] + items.length) % items.length : i + keys[e.key];
    onChange(items[next].id);
    refs.current[items[next].id]?.focus();
  };
  return (
    <div className={`tabbar ${variant}`} role="tablist" aria-label={label}>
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
          onKeyDown={(e) => move(e, i)}
        >
          {it.dot ? <span className="tab-dot" aria-hidden="true" /> : null}
          {it.icon || null}
          <span>{it.label}</span>
        </button>
      ))}
    </div>
  );
}
