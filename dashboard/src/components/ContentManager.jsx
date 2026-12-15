import { memo, useMemo, useState } from 'react';
import { api, errorText, ApiError } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { useGuild } from '../pages/guildContext.js';
import { Alert, ErrorState, Loader, useToast } from './Feedback.jsx';
import FormField, { fallbackValue } from './FormField.jsx';
import Icon from './Icon.jsx';

const hex = (n) => (Number.isInteger(n) ? `#${n.toString(16).padStart(6, '0')}` : '#5865f2');
const typeKeyOf = (cid) => (cid === 'sticky' ? 'mode' : 'response_type');

/** Field `text` hanya untuk mode teks, field `embed_*` hanya untuk mode embed. */
function visible(spec, draft, cid) {
  const type = draft[typeKeyOf(cid)];
  if (spec.key === 'text') return type === 'text';
  if (spec.key.startsWith('embed_')) return type === 'embed';
  return true;
}

const blank = (def) => Object.fromEntries(def.fields.map((f) => [f.key, fallbackValue(f)]));

function Preview({ cid, item }) {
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

const Row = memo(function Row({ cid, item, resources, onEdit, onAskDelete, asking, onConfirm, onCancel, busy }) {
  const { t } = useI18n();
  const title = cid === 'sticky' ? `#${resources?.channels?.find((c) => c.id === item.channel_id)?.name || t('ui.content.unknownChannel')}` : item.trigger;
  const kind = item[typeKeyOf(cid)];
  const body = kind === 'embed' ? (item.embed_title || item.embed_description || '') : (item.text || '');
  return (
    <li className="dc-row">
      <div className="dc-main">
        <div className="dc-head"><strong className="dc-title">{title}</strong><span className="badge">{t(kind === 'embed' ? 'ui.content.typeEmbed' : 'ui.content.typeText')}</span></div>
        <p className="dc-sub">{body.slice(0, 140)}</p>
      </div>
      {asking ? (
        <div className="actions dc-actions" role="group" aria-label={t('ui.content.deleteAsk')}>
          <span className="help" style={{ margin: 0 }}>{t('ui.content.deleteAsk')}</span>
          <button type="button" className="btn danger sm" disabled={busy} onClick={onConfirm}>{t('ui.content.deleteYes')}</button>
          <button type="button" className="btn outline sm" disabled={busy} onClick={onCancel}>{t('ui.content.cancel')}</button>
        </div>
      ) : (
        <div className="actions dc-actions">
          <button type="button" className="btn tonal sm" onClick={onEdit}><Icon name="edit" size={18} /> {t('ui.content.edit')}</button>
          <button type="button" className="btn outline sm" onClick={onAskDelete} aria-label={`${t('ui.content.remove')}: ${title}`}><Icon name="trash" size={18} /></button>
        </div>
      )}
    </li>
  );
});

function ItemEditor({ def, item, resources, onDone, onCancel }) {
  const { t } = useI18n();
  const toast = useToast();
  const { guildId } = useGuild();
  const isNew = !item;
  const cid = def.id;
  const [draft, setDraft] = useState(() => ({ ...blank(def), ...(item || {}) }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const idOf = item ? (cid === 'sticky' ? item.channel_id : item.id) : null;

  const save = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setErrors({}); setFormError(null);
    const body = Object.fromEntries(def.fields.filter((f) => visible(f, draft, cid) || f.key === typeKeyOf(cid)).map((f) => [f.key, draft[f.key]]));
    try {
      const path = `/guilds/${guildId}/content/${cid}`;
      const out = isNew ? await api(path, { method: 'POST', body }) : await api(`${path}/${idOf}`, { method: 'PUT', body });
      const label = cid === 'sticky' ? '#' + (resources?.channels?.find((c) => c.id === out.item.channel_id)?.name || '') : out.item.trigger;
      toast({ kind: 'success', title: t(isNew ? 'ui.content.created' : 'ui.content.updated'), body: t(isNew ? 'ui.content.createdBody' : 'ui.content.updatedBody', { name: label }) });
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
  const unmatched = Object.keys(errors).filter((k) => !def.fields.some((f) => f.key === k));

  return (
    <form onSubmit={save} noValidate className="module-form">
      <div className="panel">
        <h2>{t(isNew ? 'ui.content.newTitle' : 'ui.content.editTitle')}</h2>
        {formError && !Object.keys(errors).length ? <Alert kind="bad">{errorText(t, formError)}</Alert> : null}
        {unmatched.length ? <Alert kind="bad">{errorText(t, formError)}: {unmatched.join(', ')}</Alert> : null}
        {def.fields.filter((f) => visible(f, draft, cid)).map((spec) => (
          <FormField
            key={spec.key} mod={cid} spec={!isNew && spec.key === 'channel_id' ? { ...spec, readonly: true } : spec}
            value={draft[spec.key]} resources={resources} errors={errors} onChange={set(spec.key)}
          />
        ))}
      </div>
      <div className="panel">
        <h3 className="section-title">{t('ui.content.preview')}</h3>
        <Preview cid={cid} item={draft} />
        <p className="help">{t('ui.content.previewHint')}</p>
      </div>
      <div className="actions">
        <button type="submit" className="btn" disabled={saving}><Icon name="check" size={18} /> {saving ? t('ui.content.saving') : t('ui.content.save')}</button>
        <button type="button" className="btn outline" disabled={saving} onClick={onCancel}>{t('ui.content.cancel')}</button>
      </div>
    </form>
  );
}

/** Daftar + editor item untuk satu koleksi konten (autoresponder, sticky). */
export default function ContentManager({ collection }) {
  const { t } = useI18n();
  const toast = useToast();
  const { guildId, overview } = useGuild();
  const list = useAsync(() => api(`/guilds/${guildId}/content/${collection}`), [guildId, collection], { cacheKey: `content:${guildId}:${collection}` });
  const [editing, setEditing] = useState(null);
  const [asking, setAsking] = useState(null);
  const [busy, setBusy] = useState(false);
  const resources = overview.resources;
  const idOf = (it) => (collection === 'sticky' ? it.channel_id : it.id);
  const items = list.data?.items;
  const sorted = useMemo(() => (items || []).slice(), [items]);

  if (list.status === 'loading') return <Loader message={t('loader.modules')} />;
  if (list.status === 'error') return <ErrorState error={list.error} text={(e) => errorText(t, e)} onRetry={() => list.reload()} />;
  const def = list.data;

  if (editing) {
    return (
      <>
        <button type="button" className="btn text sm" onClick={() => setEditing(null)}>{t('ui.content.back')}</button>
        <ItemEditor
          key={editing === 'new' ? 'new' : idOf(editing)} def={def} item={editing === 'new' ? null : editing} resources={resources}
          onDone={() => { setEditing(null); list.reload(); }} onCancel={() => setEditing(null)}
        />
      </>
    );
  }

  const remove = async (it) => {
    setBusy(true);
    try {
      await api(`/guilds/${guildId}/content/${collection}/${idOf(it)}`, { method: 'DELETE' });
      toast({ kind: 'delete', title: t('ui.content.deleted'), body: t('ui.content.deletedBody', { name: collection === 'sticky' ? `#${resources?.channels?.find((c) => c.id === it.channel_id)?.name || ''}` : it.trigger }) });
      setAsking(null);
      list.reload();
    } catch (err) {
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, err) });
    }
    setBusy(false);
  };

  const full = sorted.length >= def.max;
  return (
    <section className="panel">
      <div className="dc-bar">
        <div><h2 style={{ margin: 0 }}>{t('ui.content.title')}</h2><p className="help" style={{ margin: 0 }}>{t('ui.content.count', { n: sorted.length, max: def.max })}</p></div>
        <button type="button" className="btn" disabled={full} onClick={() => setEditing('new')}><Icon name="plus" size={18} /> {t('ui.content.add')}</button>
      </div>
      <p className="help">{t(collection === 'sticky' ? 'ui.content.stickyNote' : 'ui.content.arNote')}</p>
      {sorted.length === 0 ? <p className="muted">{t('ui.content.empty')}</p> : (
        <ul className="dc-list">
          {sorted.map((it) => (
            <Row
              key={idOf(it)} cid={collection} item={it} resources={resources} busy={busy} asking={asking === idOf(it)}
              onEdit={() => setEditing(it)} onAskDelete={() => setAsking(idOf(it))} onCancel={() => setAsking(null)} onConfirm={() => remove(it)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
