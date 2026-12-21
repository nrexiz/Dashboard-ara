import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText, ApiError } from '../api/client.js';
import { useI18n } from '../i18n/index.jsx';
import { useGuild } from '../pages/guildContext.js';
import { Alert, useToast } from './Feedback.jsx';
import AutosaveCard, { AUTOSAVE_MS } from './AutosaveCard.jsx';
import FormField, { isVisible } from './FormField.jsx';
import ModulePreview from './ModulePreview.jsx';
import PermAlerts from './PermAlerts.jsx';
import Tabs from './Tabs.jsx';
import Switch from './Switch.jsx';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Formulir semua pengaturan satu modul: tab grup, bagian, dan simpan otomatis 7 detik setelah perubahan terakhir. */
export default function ModuleForm({ module: m, onSaved, name, showToggle = true }) {
  const { t } = useI18n();
  const { guildId, overview } = useGuild();
  const toast = useToast();
  const reason = overview?.access?.reason;
  const isOwner = reason === 'owner';
  const isAdmin = isOwner || reason === 'admin';
  const [draft, setDraft] = useState(m.values || {});
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [group, setGroup] = useState(m.groups?.[0]);
  const [auto, setAuto] = useState('idle');
  const [seconds, setSeconds] = useState(AUTOSAVE_MS / 1000);
  const [run, setRun] = useState(0);
  /** General: mode Server Owner hanya untuk owner sungguhan; daftar izin berbahaya untuk owner atau Administrator. */
  const fieldLocked = (spec) => {
    if (m.id !== 'general') return false;
    if (spec.key === 'setup_perm_owner') return !isOwner;
    if (spec.key.startsWith('setup_perm_')) return !isOwner && !!(m.values?.setup_perm_owner || draft.setup_perm_owner);
    if (spec.key === 'dangerous_perms') return !isAdmin;
    return false;
  };
  const timer = useRef(null);
  const ticker = useRef(null);
  const pending = useRef(false);

  const locked = Boolean(m.beta?.locked);

  useEffect(() => { setDraft(m.values || {}); setErrors({}); setFormError(null); }, [m]);
  useEffect(() => { setGroup((g) => (m.groups?.includes(g) ? g : m.groups?.[0])); }, [m.id, m.groups]);

  const changed = useMemo(() => Object.fromEntries(Object.keys(draft).filter((k) => !same(draft[k], m.values?.[k])).map((k) => [k, draft[k]])), [draft, m.values]);
  const dirty = Object.keys(changed).length > 0;
  const changeKey = JSON.stringify(changed);
  const fieldsOf = (g) => m.fields.filter((f) => f.group === g);

  const patch = async (body, okToast) => {
    const { module } = await api(`/guilds/${guildId}/modules/${m.id}`, { method: 'PATCH', body });
    onSaved(module);
    if (okToast) toast(okToast);
    return module;
  };

  const clearTimers = useCallback(() => {
    clearTimeout(timer.current);
    clearInterval(ticker.current);
  }, []);
  const stopTimers = useCallback(() => {
    clearTimers();
    pending.current = false;
  }, [clearTimers]);

  const save = async (e) => {
    e?.preventDefault();
    if (!dirty || saving || locked) return;
    stopTimers();
    setSaving(true); setAuto('saving'); setErrors({}); setFormError(null);
    try {
      await patch(changed, { kind: 'success', title: t('ui.toast.savedTitle'), body: t('ui.toast.savedBody', { name }) });
      setAuto('idle');
    } catch (err) {
      const list = err instanceof ApiError && err.code === 'validation_failed' ? err.data.fields || [] : [];
      if (list.length) {
        setErrors(Object.fromEntries(list.map((f) => [f.field, f.code])));
        const first = list[0].field.replace(/\[\d+\].*$/, '');
        const hit = m.fields.find((f) => f.key === first);
        if (hit?.group) setGroup(hit.group);
      }
      setFormError(err);
      setAuto('failed');
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, err) });
    }
    setSaving(false);
  };

  const saveRef = useRef(save);
  saveRef.current = save;
  const live = useRef({});
  live.current = { changed, dirty, locked, guildId, id: m.id, name, onSaved, toast, t };

  useEffect(() => {
    stopTimers();
    if (!dirty || locked || m.available === false) { if (!dirty) setAuto('idle'); return undefined; }
    const end = Date.now() + AUTOSAVE_MS;
    pending.current = true;
    setAuto('counting'); setSeconds(AUTOSAVE_MS / 1000); setRun((r) => r + 1);
    ticker.current = setInterval(() => setSeconds(Math.max(1, Math.ceil((end - Date.now()) / 1000))), 250);
    timer.current = setTimeout(() => { stopTimers(); saveRef.current(); }, AUTOSAVE_MS);
    return clearTimers;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changeKey, locked]);

  // Pindah halaman saat hitung mundur masih jalan: simpan sekarang agar perubahan tidak hilang.
  useEffect(() => () => {
    if (!pending.current) return;
    const { changed: body, guildId: gid, id, name: nm, onSaved: done, toast: say, t: tr } = live.current;
    api(`/guilds/${gid}/modules/${id}`, { method: 'PATCH', body })
      .then(({ module }) => { done(module); say({ kind: 'success', title: tr('ui.toast.savedTitle'), body: tr('ui.toast.savedBody', { name: nm }) }); })
      .catch((err) => say({ kind: 'error', title: tr('ui.toast.errorTitle'), body: errorText(tr, err) }));
  }, []);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const cancelAuto = () => { stopTimers(); setAuto('paused'); };
  const discard = () => { stopTimers(); setDraft(m.values || {}); setErrors({}); setFormError(null); setAuto('idle'); };

  const toggleKey = m.toggle;
  const [toggling, setToggling] = useState(false);
  const flip = async (next) => {
    setToggling(true);
    try {
      await patch({ [toggleKey]: next }, { kind: next ? 'success' : 'delete', title: t(next ? 'ui.toast.toggledOn' : 'ui.toast.toggledOff', { name }) });
    } catch (err) {
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, err) });
    }
    setToggling(false);
  };

  const unmatched = Object.keys(errors).filter((k) => !m.fields.some((f) => f.key === k || k.startsWith(`${f.key}[`)));
  const tabs = (m.groups || []).map((g) => ({ id: g, label: t.has(`g.${m.id}.${g}`) ? t(`g.${m.id}.${g}`) : g }));
  const visible = fieldsOf(group).filter((f) => f.key !== toggleKey && isVisible(f, draft));
  let lastSection = null;

  return (
    <form onSubmit={save} noValidate className="module-form">
      <PermAlerts bot={overview.bot} needs={m.needs?.length ? m.needs : null} />
      {locked ? (
        <Alert kind="warn" title={t('ui.beta.lockedTitle')}>
          {t('ui.beta.lockedBody')} <Link to={`/g/${guildId}/beta`}>{t('ui.beta.open')}</Link>
        </Alert>
      ) : null}
      {m.available === false ? <Alert kind="warn">{t('modules.notReady', { cmd: m.command })}</Alert> : null}
      {m.error ? <Alert kind="bad">{t('modules.readFailed')}</Alert> : null}
      {formError && !unmatched.length && !Object.keys(errors).length ? <Alert kind="bad">{errorText(t, formError)}</Alert> : null}
      {unmatched.length ? <Alert kind="bad">{errorText(t, formError)}: {unmatched.join(', ')}</Alert> : null}

      {showToggle && toggleKey ? (
        <div className="panel switch-panel">
          <div className="switch-row">
            <div><strong id={`tg-${m.id}`}>{t('modules.toggleLabel', { name })}</strong><p className="help" style={{ margin: 0 }}>{t(`modules.status.${m.values?.[toggleKey] ? 'on' : 'off'}`)}</p></div>
            <Switch checked={!!m.values?.[toggleKey]} disabled={toggling || saving || locked || !!m.error} onChange={flip} aria-labelledby={`tg-${m.id}`} />
          </div>
        </div>
      ) : null}

      {tabs.length > 1 ? <Tabs items={tabs} value={group} onChange={setGroup} label={t('ui.tabs.groups')} idPrefix={`g-${m.id}`} /> : null}

      <div className="panel panel-swap" key={group} id={`g-${m.id}-panel`} role="tabpanel" aria-labelledby={`g-${m.id}-${group}`}>
        {visible.map((spec) => {
          const head = spec.section && spec.section !== lastSection ? spec.section : null;
          lastSection = spec.section || lastSection;
          return (
            <div key={spec.key}>
              {head ? <h3 className="section-title">{t.has(`s.${m.id}.${head}`) ? t(`s.${m.id}.${head}`) : head}</h3> : null}
              <FormField mod={m.id} spec={spec} value={draft[spec.key]} resources={overview.resources} errors={errors} readOnlyAll={locked || fieldLocked(spec)} onChange={(v) => setDraft((d) => ({ ...d, [spec.key]: v }))} />
            </div>
          );
        })}
      </div>

      <ModulePreview moduleId={m.id} group={group} draft={draft} />

      {dirty && !locked && auto !== 'idle' ? (
        <AutosaveCard
          state={auto} seconds={seconds} run={run} name={name}
          onCancel={cancelAuto} onSaveNow={() => save()} onDiscard={discard}
        />
      ) : null}
    </form>
  );
}
