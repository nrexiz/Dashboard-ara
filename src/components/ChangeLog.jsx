import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import Icon from './Icon.jsx';

const FIRST = 5;
const PAGE = 20;
const UNITS = [['day', 86_400_000], ['hour', 3_600_000], ['minute', 60_000], ['second', 1000]];

function relative(lang, iso) {
  const diff = new Date(iso).getTime() - Date.now();
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  for (const [unit, ms] of UNITS) if (Math.abs(diff) >= ms || unit === 'second') return rtf.format(Math.round(diff / ms), unit);
  return '';
}

function ValueText({ v }) {
  const { t } = useI18n();
  if (v === null || v === undefined || v === '') return <span className="muted">{t('home.audit.valueEmpty')}</span>;
  if (typeof v === 'boolean') return t(v ? 'common.on' : 'common.off');
  if (Array.isArray(v)) {
    const shown = v.slice(0, 4).map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(', ');
    return v.length ? <>{shown}{v.length > 4 ? ` ${t('home.audit.itemsMore', { n: v.length - 4 })}` : ''}</> : <span className="muted">{t('home.audit.valueEmpty')}</span>;
  }
  if (typeof v === 'object') return <code>{JSON.stringify(v).slice(0, 120)}</code>;
  const s = String(v);
  return s.length > 140 ? `${s.slice(0, 140)}...` : s;
}

function Entry({ a, open, onToggle }) {
  const { t, lang } = useI18n();
  const fmtDate = (opts) => new Intl.DateTimeFormat(lang, opts).format(new Date(a.at));
  const name = t.has(`m.${a.module}.name`) ? t(`m.${a.module}.name`) : t('nav.beta');
  const keys = Object.keys(a.changes || {});
  const label = (k) => (t.has(`f.${a.module}.${k}.label`) ? t(`f.${a.module}.${k}.label`) : k);
  const summary = a.module === 'beta' ? t('home.audit.created') : keys.map(label).join(', ');
  const panelId = `chg-${a.id}`;

  return (
    <li className={`chg${open ? ' open' : ''}`}>
      <button type="button" className="chg-head" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
        <span className="chg-main">
          <span className="row-title">{name}: {summary}</span>
          <span className="desc">{t('home.audit.by', { name: a.userName || a.userId })}, {fmtDate({ dateStyle: 'medium', timeStyle: 'short' })}</span>
        </span>
        <Icon name="chevron" size={18} className="chg-chev" />
      </button>
      <div className="chg-body" id={panelId} role="region" aria-label={`${name}: ${summary}`} aria-hidden={!open}>
        <div className="chg-inner">
          <dl className="chg-meta">
            <div><dt>{t('home.audit.moduleLabel')}</dt><dd>{name}</dd></div>
            <div><dt>{t('home.audit.commandLabel')}</dt><dd>{a.command ? <code>{a.command}</code> : <span className="muted">{t('home.audit.valueEmpty')}</span>}</dd></div>
            <div><dt>{t('home.audit.whoLabel')}</dt><dd>{a.userName || a.userId} | <code>{a.userId}</code></dd></div>
            <div><dt>{t('home.audit.whenLabel')}</dt><dd><time dateTime={a.at}>{fmtDate({ dateStyle: 'medium', timeStyle: 'medium' })}</time> ({relative(lang, a.at)})</dd></div>
            <div><dt>{t('home.audit.actionLabel')}</dt><dd>{t.has(`home.audit.action.${a.action}`) ? t(`home.audit.action.${a.action}`) : a.action}</dd></div>
          </dl>
          <h3 className="chg-sub">{t('home.audit.changedLabel')}</h3>
          {keys.length ? (
            <ul className="chg-fields">
              {keys.map((k) => (
                <li key={k}>
                  <span className="chg-key">{t.has(`f.${a.module}.${k}.label`) ? label(k) : (k === 'item' ? t('ui.content.title') : k)}</span>
                  <span className="chg-val"><span className="muted">{t('home.audit.before')}</span> <ValueText v={a.changes[k]?.from} /></span>
                  <span className="chg-val"><span className="muted">{t('home.audit.after')}</span> <ValueText v={a.changes[k]?.to} /></span>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{t('home.audit.noDetail')}</p>}
        </div>
      </div>
    </li>
  );
}

/** Lima perubahan terbaru; "Lihat semua" memuat riwayat lebih panjang di tempat yang sama. */
export default function ChangeLog({ guildId, version }) {
  const { t } = useI18n();
  const [state, setState] = useState({ status: 'loading', items: [], hasMore: false, next: null });
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(null);
  const [more, setMore] = useState(false);
  const run = useRef(0);

  const load = useCallback(async (limit, before = null, append = false) => {
    const id = ++run.current;
    try {
      const q = new URLSearchParams({ limit: String(limit) });
      if (before) q.set('before', before);
      const d = await api(`/guilds/${guildId}/audit?${q}`);
      if (id !== run.current) return;
      setState((s) => ({ status: 'ready', items: append ? [...s.items, ...d.items] : d.items, hasMore: d.hasMore, next: d.nextBefore }));
    } catch {
      if (id === run.current) setState((s) => ({ ...s, status: s.items.length ? 'ready-error' : 'error' }));
    }
  }, [guildId]);

  useEffect(() => { setAll(false); setOpen(null); load(FIRST); }, [load, version]);

  const showAll = async () => { setAll(true); setMore(true); await load(PAGE); setMore(false); };
  const showLess = () => { setAll(false); setOpen(null); load(FIRST); };
  const loadMore = async () => { setMore(true); await load(PAGE, state.next, true); setMore(false); };

  const { status, items } = state;
  return (
    <section className="panel" aria-labelledby="audit">
      <h2 id="audit">{t('home.audit.title')}</h2>
      {status === 'loading' ? <p className="muted" role="status">{t('home.audit.loading')}</p> : null}
      {status === 'error' ? <p className="muted" role="alert">{t('home.audit.loadFailed')}</p> : null}
      {status === 'ready' && !items.length ? <p className="muted">{t('home.audit.empty')}</p> : null}
      {items.length ? (
        <ul className="list chg-list">
          {items.map((a) => <Entry key={a.id} a={a} open={open === a.id} onToggle={() => setOpen(open === a.id ? null : a.id)} />)}
        </ul>
      ) : null}
      {status === 'ready-error' ? <p className="muted" role="alert">{t('home.audit.loadFailed')}</p> : null}
      {items.length ? (
        <div className="actions chg-actions">
          {!all && state.hasMore ? <button type="button" className="btn tonal sm" disabled={more} onClick={showAll}>{t('home.audit.showAll')}</button> : null}
          {all && state.hasMore ? <button type="button" className="btn tonal sm" disabled={more} onClick={loadMore}>{t('home.audit.loadMore')}</button> : null}
          {all ? <button type="button" className="btn text sm" disabled={more} onClick={showLess}>{t('home.audit.showLess')}</button> : null}
        </div>
      ) : null}
    </section>
  );
}
