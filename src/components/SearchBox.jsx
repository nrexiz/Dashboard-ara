import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n/index.jsx';
import { loadIndex, search } from '../search/index.js';
import Icon from './Icon.jsx';

export function hrefFor(base, to) {
  const q = to.query ? `?${new URLSearchParams(to.query)}` : '';
  const h = to.hash ? `#${to.hash}` : '';
  return `${base}${to.page ? `/${to.page}` : ''}${q}${h}`;
}

/** Cari modul, halaman, perintah, FAQ, dan panduan. Tidak mencari data bot. */
export default function SearchBox({ base }) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(null);
  const [cursor, setCursor] = useState(0);
  const wrap = useRef(null);
  const listId = useId();

  useEffect(() => { setIndex(null); }, [lang]);
  useEffect(() => {
    const away = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, []);

  const ensure = () => { if (!index) loadIndex(lang).then(setIndex); };
  const groups = useMemo(() => (index && q.trim() ? search(index, q) : []), [index, q]);
  const flat = groups.flatMap((g) => g.items);

  const go = (entry) => {
    setOpen(false);
    setQ('');
    navigate(hrefFor(base, entry.to));
  };

  const onKey = (e) => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (!flat.length) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setCursor((c) => (c + 1) % flat.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setCursor((c) => (c - 1 + flat.length) % flat.length); }
    if (e.key === 'Enter') { e.preventDefault(); go(flat[cursor]); }
  };

  let n = -1;
  return (
    <div className="search" ref={wrap} role="search">
      <label className="sr-only" htmlFor={`${listId}-in`}>{t('search.label')}</label>
      <Icon name="search" className="icon-lead" size={20} />
      <input
        id={`${listId}-in`} className="input" type="search" autoComplete="off" value={q}
        placeholder={t('search.placeholder')}
        role="combobox" aria-expanded={open && !!q.trim()} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={flat.length ? `${listId}-${cursor}` : undefined}
        onFocus={() => { ensure(); setOpen(true); }}
        onChange={(e) => { setQ(e.target.value); setCursor(0); setOpen(true); ensure(); }}
        onKeyDown={onKey}
      />
      {open && q.trim() ? (
        <div className="search-pop" id={listId} role="listbox">
          {!index ? <p className="search-note">{t('search.loading')}</p> : null}
          {index && !groups.length ? <p className="search-note">{t('search.none', { q })}</p> : null}
          {groups.map((g) => (
            <div key={g.kind}>
              <h3>{t(`search.group.${g.kind}`)}</h3>
              <ul>
                {g.items.map((it) => {
                  n += 1;
                  const i = n;
                  return (
                    <li key={`${g.kind}-${it.title}-${i}`} role="presentation">
                      <a
                        id={`${listId}-${i}`} role="option" aria-selected={i === cursor} href={hrefFor(base, it.to)}
                        onClick={(e) => { e.preventDefault(); go(it); }} onMouseEnter={() => setCursor(i)}
                      >
                        {it.title}
                        {it.sub ? <small>{it.sub}</small> : null}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
          {index ? <p className="search-note">{t('search.hint')}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
