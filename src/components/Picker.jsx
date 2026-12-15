import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';

const MAX_RENDER = 200;

/**
 * Combobox kustom (bukan <select>): cari, kelompok, opsi nonaktif beralasan, navigasi papan ketik.
 * Di layar sempit tampil sebagai sheet dari bawah. Dipakai oleh ChannelSelect, CategorySelect, dan RoleSelect.
 *
 * options: [{ id, label, group?, disabled?, hint?, lead? }]
 * value: string | null (single) atau string[] (multiple)
 */
export default function Picker({ id, options, value, onChange, multiple = false, max = Infinity, nullable = true, placeholder, describedBy, invalid, disabled, renderChip }) {
  const { t } = useI18n();
  const uid = useId();
  const listId = `${uid}-list`;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const wrap = useRef(null);
  const trigger = useRef(null);
  const input = useRef(null);

  const selected = useMemo(() => (multiple ? (value || []) : value ? [value] : []), [value, multiple]);
  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const full = multiple && selected.length >= max;

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = needle ? options.filter((o) => o.label.toLowerCase().includes(needle) || (o.group || '').toLowerCase().includes(needle)) : options;
    return list.slice(0, MAX_RENDER);
  }, [options, q]);

  const close = useCallback((refocus = true) => {
    setOpen(false); setQ('');
    if (refocus) trigger.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (wrap.current && !wrap.current.contains(e.target)) close(false); };
    document.addEventListener('pointerdown', away);
    input.current?.focus();
    return () => document.removeEventListener('pointerdown', away);
  }, [open, close]);

  useEffect(() => { setCursor(0); }, [q, open]);
  useEffect(() => {
    if (!open) return;
    document.getElementById(`${uid}-o${cursor}`)?.scrollIntoView({ block: 'nearest' });
  }, [cursor, open, uid]);

  const choose = (o) => {
    if (o.disabled) return;
    if (multiple) {
      if (selected.includes(o.id)) onChange(selected.filter((x) => x !== o.id));
      else if (!full) onChange([...selected, o.id]);
    } else {
      onChange(o.id);
      close();
    }
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => Math.min(shown.length - 1, c + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => Math.max(0, c - 1)); }
    else if (e.key === 'Home') { e.preventDefault(); setCursor(0); }
    else if (e.key === 'End') { e.preventDefault(); setCursor(shown.length - 1); }
    else if (e.key === 'Enter') { e.preventDefault(); if (shown[cursor]) choose(shown[cursor]); }
    else if (e.key === 'Tab') close(false);
  };

  const label = (idv) => byId.get(idv)?.label ?? t('ui.picker.unknown', { id: idv });
  const single = !multiple && value ? byId.get(value) : null;

  let lastGroup = null;
  return (
    <div className="picker" ref={wrap}>
      {multiple && selected.length ? (
        <div className="chips" style={{ marginBottom: 'var(--s2)' }}>
          {selected.map((sid) => (
            <span key={sid} className="chip">{renderChip ? renderChip(byId.get(sid), sid) : label(sid)}
              <button type="button" aria-label={`${t('common.remove')} ${label(sid)}`} onClick={() => onChange(selected.filter((x) => x !== sid))}>×</button>
            </span>
          ))}
        </div>
      ) : null}

      <button
        type="button" id={id} ref={trigger} className="picker-trigger" disabled={disabled}
        aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-invalid={invalid || undefined} aria-describedby={describedBy}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); setOpen(true); } }}
      >
        <span className={single || multiple ? '' : 'muted'}>
          {multiple ? placeholder : single ? <>{single.lead}{single.label}</> : value ? t('ui.picker.unknown', { id: value }) : placeholder}
        </span>
        {multiple && selected.length ? <small className="muted">{t('ui.picker.selected', { n: selected.length })}</small> : null}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>

      {open ? (
        <>
          <div className="picker-scrim" onClick={() => close(false)} aria-hidden="true" />
          <div className="picker-pop">
            <input
              ref={input} className="input picker-search" type="search" value={q} placeholder={t('ui.picker.search')} aria-label={t('ui.picker.search')}
              role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={shown[cursor] ? `${uid}-o${cursor}` : undefined} aria-autocomplete="list"
              onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
            />
            {multiple && max !== Infinity ? <p className="help picker-note">{t('ui.picker.limit', { n: max })}</p> : null}
            <ul id={listId} role="listbox" aria-multiselectable={multiple || undefined} className="picker-list">
              {!multiple && nullable && !q ? (
                <li role="option" aria-selected={!value} className="picker-opt" id={`${uid}-none`} onClick={() => { onChange(null); close(); }}>
                  <span className="muted">{t('ui.picker.none')}</span>
                </li>
              ) : null}
              {shown.map((o, i) => {
                const head = o.group !== lastGroup ? o.group : null;
                lastGroup = o.group;
                const on = selected.includes(o.id);
                return (
                  <li key={o.id} role="presentation">
                    {head ? <div className="picker-group" role="presentation">{head}</div> : null}
                    <div
                      role="option" id={`${uid}-o${i}`} aria-selected={on} aria-disabled={o.disabled || (full && !on) || undefined}
                      className={`picker-opt${i === cursor ? ' cur' : ''}${on ? ' on' : ''}`}
                      onMouseMove={() => setCursor(i)} onClick={() => choose(o)}
                    >
                      {multiple ? <span className={`picker-check${on ? ' on' : ''}`} aria-hidden="true" /> : null}
                      <span className="picker-lead" aria-hidden="true">{o.lead}</span>
                      <span className="picker-label">{o.label}</span>
                      {o.hint ? <small className="picker-hint">{o.hint}</small> : null}
                    </div>
                  </li>
                );
              })}
              {!shown.length ? <li className="picker-empty muted" role="presentation">{t('ui.picker.empty')}</li> : null}
            </ul>
            <div className="picker-foot">
              <button type="button" className="btn text sm" onClick={() => close()}>{t('common.close')}</button>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}
