import { memo, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText, ApiError } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { useGuild } from '../pages/guildContext.js';
import { Alert, ErrorState, Loader, useToast } from './Feedback.jsx';
import FormField, { fallbackValue } from './FormField.jsx';
import Icon from './Icon.jsx';

const hex = (n) => (Number.isInteger(n) ? `#${n.toString(16).padStart(6, '0')}` : '#5865f2');
const typeKeyOf = (cid) => (cid === 'sticky' ? 'mode' : 'response_type');
const MESSAGE_COLLECTIONS = new Set(['autoresponder', 'sticky']);
const NOTE = { autoresponder: 'arNote', sticky: 'stickyNote', warnpunish: 'warnpunishNote', reasons: 'reasonsNote', v2: 'v2Note', rrpanels: 'rrpanelsNote', rrentries: 'rrentriesNote', temproles: 'temprolesNote', giveaways: 'giveawaysNote', ticketpanels: 'ticketpanelsNote' };
const DELETE_NOTE = { v2: 'deleteV2Note', rrpanels: 'deleteRrNote', rrentries: 'deleteEntryNote', temproles: 'deleteTempNote', giveaways: 'deleteGiveawayNote', ticketpanels: 'deleteTicketNote' };
const ACTIONS_FOR = { ongoing: 'end', ended: 'reroll' };
const NEW_DEFAULTS = { giveaways: { duration_min: 60 } };
const TIMED = ['mute', 'tempban', 'temprole'];
const ROLED = ['temprole', 'role'];

/** Field yang tidak relevan untuk pilihan saat ini disembunyikan. */
function visible(spec, draft, cid) {
  if (MESSAGE_COLLECTIONS.has(cid)) {
    const type = draft[typeKeyOf(cid)];
    if (spec.key === 'text') return type === 'text';
    if (spec.key.startsWith('embed_')) return type === 'embed';
  }
  if (cid === 'warnpunish') {
    if (spec.key === 'duration_s') return TIMED.includes(draft.action);
    if (spec.key === 'role_id') return ROLED.includes(draft.action);
  }
  return true;
}

const blank = (def) => ({ ...Object.fromEntries(def.fields.map((f) => [f.key, f.type === 'v2map' ? {} : fallbackValue(f)])), ...NEW_DEFAULTS[def.id] });

function useFormatters() {
  const { t, lang } = useI18n();
  const { overview } = useGuild();
  const resources = overview.resources;
  const duration = (total) => {
    const units = [['day', 86400], ['hour', 3600], ['minute', 60], ['second', 1]];
    let left = Math.max(0, Math.round(total));
    const parts = [];
    for (const [unit, size] of units) {
      const n = Math.floor(left / size);
      if (n) { parts.push(new Intl.NumberFormat(lang, { style: 'unit', unit, unitDisplay: 'long' }).format(n)); left -= n * size; }
      if (parts.length === 2) break;
    }
    return parts.join(' ');
  };
  const channelName = (id) => resources?.channels?.find((c) => c.id === id)?.name || t('ui.content.unknownChannel');
  const roleName = (id) => resources?.roles?.find((r) => r.id === id)?.name || t('ui.content.unknownRole');
  const actionName = (v) => (t.has(`f.warnpunish.action.${v}`) ? t(`f.warnpunish.action.${v}`) : v);

  const title = (cid, it) => {
    if (cid === 'sticky') return `#${channelName(it.channel_id)}`;
    if (cid === 'warnpunish') return t('ui.content.rule', { n: it.warn_count, action: actionName(it.action) });
    if (cid === 'reasons') return it.key;
    if (cid === 'v2') return it.label || t('ui.content.noLabel');
    if (cid === 'rrpanels') return t('ui.content.panelTitle', { type: t(`f.rrpanels.panel_type.${it.panel_type}`), name: channelName(it.channel_id) });
    if (cid === 'rrentries') return t('ui.content.entryTitle', { emoji: it.emoji, role: roleName(it.role_id) });
    if (cid === 'temproles') return it.user_name || it.user_id || t('ui.content.unknownUser');
    if (cid === 'giveaways') return it.prize;
    if (cid === 'ticketpanels') return it.name;
    return it.trigger;
  };
  const sub = (cid, it) => {
    if (cid === 'warnpunish') {
      const bits = [];
      if (it.duration_s) bits.push(t('ui.content.ruleFor', { time: duration(it.duration_s) }));
      if (it.role_id) bits.push(t('ui.content.ruleRole', { role: roleName(it.role_id) }));
      return bits.join(', ');
    }
    if (cid === 'reasons') return it.text || '';
    if (cid === 'giveaways') return t('ui.content.giveawaySub', { status: t(`ui.content.gw.${it.status}`), name: channelName(it.channel_id), n: it.participants || 0, winners: it.winners_count });
    if (cid === 'ticketpanels') return t('ui.content.ticketSub', { n: (it.questions || []).length });
    if (cid === 'rrpanels') return t('ui.content.panelSub', { n: (it.items || []).length, roles: (it.items || []).map((i) => `${i.emoji ? `${i.emoji} ` : ''}${roleName(i.role_id)}`).join(', ') });
    if (cid === 'rrentries') return t('ui.content.entrySub', { id: it.message_id, name: channelName(it.channel_id) });
    if (cid === 'temproles') return t('ui.content.tempSub', { role: roleName(it.role_id), time: duration(it.expires_in_s) });
    if (cid === 'v2') {
      const firstText = (it.components || []).flatMap((c) => (c.type === 17 ? c.components || [] : [c])).find((c) => c.type === 10);
      const where = it.channel_id ? t('ui.content.inChannel', { name: channelName(it.channel_id) }) : '';
      return [where, (firstText?.content || '').replace(/^#{1,3}\s+/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ')].filter(Boolean).join(' | ');
    }
    const kind = it[typeKeyOf(cid)];
    return kind === 'embed' ? (it.embed_title || it.embed_description || '') : (it.text || '');
  };
  return { title, sub };
}

function MessagePreview({ cid, item }) {
  const { t } = useI18n();
  const embed = item[typeKeyOf(cid)] === 'embed';
  return (
    <div className="dc-preview" aria-label={t('ui.content.preview')}>
      {embed ? (
        <div className="dc-embed" style={{ borderLeftColor: hex(item.embed_color) }}>
          {item.embed_title ? <strong>{item.embed_title}</strong> : null}
          {item.embed_description ? <p>{item.embed_description}</p> : null}
          {item.embed_image ? <img src={item.embed_image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null}
        </div>
      ) : (
        <p className="dc-text">{item.text || <span className="muted">{t('ui.content.noText')}</span>}</p>
      )}
    </div>
  );
}

const Row = memo(function Row({ cid, def, item, fmt, locked, onEdit, onAskDelete, asking, onConfirm, onCancel, onAction, busy }) {
  const { t } = useI18n();
  const [armed, setArmed] = useState(false);
  const title = fmt.title(cid, item);
  const body = fmt.sub(cid, item);
  const kind = MESSAGE_COLLECTIONS.has(cid) ? item[typeKeyOf(cid)] : null;
  return (
    <li className="dc-row">
      <div className="dc-main">
        <div className="dc-head">
          <strong className="dc-title">{title}</strong>
          {kind ? <span className="badge">{t(kind === 'embed' ? 'ui.content.typeEmbed' : 'ui.content.typeText')}</span> : null}
        </div>
        {body ? <p className="dc-sub">{body.slice(0, 140)}</p> : null}
      </div>
      {asking ? (
        <div className="actions dc-actions" role="group" aria-label={t('ui.content.deleteAsk')}>
          <span className="help" style={{ margin: 0 }}>{t('ui.content.deleteAsk')}{DELETE_NOTE[cid] ? ` ${t(`ui.content.${DELETE_NOTE[cid]}`)}` : ''}</span>
          <button type="button" className="btn danger sm" disabled={busy} onClick={onConfirm}>{t('ui.content.deleteYes')}</button>
          <button type="button" className="btn outline sm" disabled={busy} onClick={onCancel}>{t('ui.content.cancel')}</button>
        </div>
      ) : (
        <div className="actions dc-actions">
          {def.actions?.length && ACTIONS_FOR[item.status] ? <button type="button" className="btn outline sm" disabled={locked || busy} onBlur={() => setArmed(false)} onClick={() => { setArmed(!armed); if (armed) onAction(ACTIONS_FOR[item.status]); }}>{t(armed ? 'ui.content.confirmAction' : `ui.content.action.${ACTIONS_FOR[item.status]}`)}</button> : null}
          <button type="button" className="btn tonal sm" disabled={locked || item.status === 'ended'} onClick={onEdit}><Icon name="edit" size={18} /> {t('ui.content.edit')}</button>
          {def.canRemove ? <button type="button" className="btn outline sm" disabled={locked} onClick={onAskDelete} aria-label={`${t('ui.content.remove')}: ${title}`}><Icon name="trash" size={18} /></button> : null}
        </div>
      )}
    </li>
  );
});

function ItemEditor({ def, item, resources, fmt, onDone, onCancel }) {
  const { t } = useI18n();
  const toast = useToast();
  const { guildId } = useGuild();
  const isNew = !item;
  const cid = def.id;
  const [draft, setDraft] = useState(() => ({ ...blank(def), ...(item || {}) }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const idOf = item ? item[def.idField] : null;

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setErrors({}); setFormError(null);
    const typeKey = MESSAGE_COLLECTIONS.has(cid) ? typeKeyOf(cid) : null;
    const body = Object.fromEntries(def.fields.filter((f) => (isNew || !f.createOnly) && (visible(f, draft, cid) || f.key === typeKey || f.key === 'action')).map((f) => [f.key, draft[f.key]]));
    try {
      const path = `/guilds/${guildId}/content/${cid}`;
      const out = isNew ? await api(path, { method: 'POST', body }) : await api(`${path}/${encodeURIComponent(idOf)}`, { method: 'PUT', body });
      toast({ kind: 'success', title: t(isNew ? 'ui.content.created' : 'ui.content.updated'), body: t(isNew ? 'ui.content.createdBody' : 'ui.content.updatedBody', { name: fmt.title(cid, out.item) }) });
      onDone();
    } catch (err) {
      const list = err instanceof ApiError && err.code === 'validation_failed' ? err.data.fields || [] : [];
      setErrors(Object.fromEntries(list.map((f) => [f.field, f.code])));
      setFormError(err);
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, err) });
    }
    setSaving(false);
  };

  const set = (key) => (v) => setDraft((d) => ({ ...d, [key]: v }));
  const unmatched = Object.keys(errors).filter((k) => !def.fields.some((f) => k === f.key || k.startsWith(`${f.key}[`) || k.startsWith(`${f.key}.`)));
  const lockedKeys = !isNew ? def.lockOnEdit : [];

  return (
    <form onSubmit={save} noValidate className="module-form">
      <div className="panel">
        <h2>{t(isNew ? 'ui.content.newTitle' : 'ui.content.editTitle')}</h2>
        {formError && !Object.keys(errors).length ? <Alert kind="bad">{errorText(t, formError)}</Alert> : null}
        {unmatched.length ? <Alert kind="bad">{errorText(t, formError)}: {unmatched.join(', ')}</Alert> : null}
        {def.fields.filter((f) => f.type !== 'v2map' && (isNew || !f.createOnly) && visible(f, draft, cid)).map((spec) => (
          <FormField
            key={spec.key} mod={cid} spec={lockedKeys.includes(spec.key) ? { ...spec, readonly: true } : spec}
            value={draft[spec.key]} resources={resources} errors={errors} onChange={set(spec.key)}
            siblings={draft} onSibling={(key, value) => set(key)(value)}
          />
        ))}
      </div>
      {MESSAGE_COLLECTIONS.has(cid) ? (
        <div className="panel">
          <h3 className="section-title">{t('ui.content.preview')}</h3>
          <MessagePreview cid={cid} item={draft} />
          <p className="help">{t('ui.content.previewHint')}</p>
        </div>
      ) : null}
      <div className="actions">
        <button type="submit" className="btn" disabled={saving}><Icon name="check" size={18} /> {saving ? t('ui.content.saving') : t('ui.content.save')}</button>
        <button type="button" className="btn outline" disabled={saving} onClick={onCancel}>{t('ui.content.cancel')}</button>
      </div>
    </form>
  );
}

/** Daftar dan editor item untuk satu koleksi: autoresponder, sticky, aturan warn, alasan tersimpan, pesan V2. */
export default function ContentManager({ collection }) {
  const { t } = useI18n();
  const toast = useToast();
  const { guildId, overview } = useGuild();
  const fmt = useFormatters();
  const list = useAsync(() => api(`/guilds/${guildId}/content/${collection}`), [guildId, collection], { cacheKey: `content:${guildId}:${collection}` });
  const [editing, setEditing] = useState(null);
  const [asking, setAsking] = useState(null);
  const [busy, setBusy] = useState(false);
  const resources = overview.resources;
  const items = list.data?.items;
  const sorted = useMemo(() => (items || []).slice(), [items]);

  if (list.status === 'loading') return <Loader message={t('loader.modules')} />;
  if (list.status === 'error') return <ErrorState error={list.error} text={(e) => errorText(t, e)} onRetry={() => list.reload()} />;
  const def = list.data;
  const idOf = (it) => it[def.idField];
  const locked = Boolean(def.beta?.locked);

  if (editing) {
    return (
      <>
        <button type="button" className="btn text sm" onClick={() => setEditing(null)}>{t('ui.content.back')}</button>
        <ItemEditor
          key={editing === 'new' ? 'new' : idOf(editing)} def={def} item={editing === 'new' ? null : editing} resources={resources} fmt={fmt}
          onDone={() => { setEditing(null); list.reload(); }} onCancel={() => setEditing(null)}
        />
      </>
    );
  }

  const remove = async (it) => {
    setBusy(true);
    try {
      await api(`/guilds/${guildId}/content/${collection}/${encodeURIComponent(idOf(it))}`, { method: 'DELETE' });
      toast({ kind: 'delete', title: t('ui.content.deleted'), body: t('ui.content.deletedBody', { name: fmt.title(collection, it) }) });
      setAsking(null);
      list.reload();
    } catch (err) {
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, err) });
    }
    setBusy(false);
  };

  const act = async (it, name) => {
    setBusy(true);
    try {
      await api(`/guilds/${guildId}/content/${collection}/${encodeURIComponent(idOf(it))}/${name}`, { method: 'POST', body: {} });
      toast({ kind: 'success', title: t('ui.content.updated'), body: t('ui.content.updatedBody', { name: fmt.title(collection, it) }) });
      list.reload();
    } catch (err) {
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, err) });
    }
    setBusy(false);
  };

  const full = sorted.length >= def.max;
  return (
    <section className="panel">
      {locked ? <Alert kind="warn" title={t('ui.beta.lockedTitle')}>{t('ui.content.locked')} <Link to={`/g/${guildId}/beta`}>{t('ui.beta.open')}</Link></Alert> : null}
      <div className="dc-bar">
        <div><h2 style={{ margin: 0 }}>{t(`ui.content.titles.${collection}`)}</h2><p className="help" style={{ margin: 0 }}>{t('ui.content.count', { n: sorted.length, max: def.max })}</p></div>
        {def.canCreate ? <button type="button" className="btn" disabled={full || locked} onClick={() => setEditing('new')}><Icon name="plus" size={18} /> {t('ui.content.add')}</button> : null}
      </div>
      <p className="help">{t(`ui.content.${NOTE[collection]}`)}</p>
      {sorted.length === 0 ? <p className="muted">{t(def.canCreate ? 'ui.content.empty' : 'ui.content.emptyEdit')}</p> : (
        <ul className="dc-list">
          {sorted.map((it) => (
            <Row
              key={idOf(it)} cid={collection} def={def} item={it} fmt={fmt} locked={locked} busy={busy} asking={asking === idOf(it)}
              onEdit={() => setEditing(it)} onAskDelete={() => setAsking(idOf(it))} onCancel={() => setAsking(null)} onConfirm={() => remove(it)} onAction={(name) => act(it, name)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
