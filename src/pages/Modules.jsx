import { memo, useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { ErrorState, Loader, useToast } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import Switch from '../components/Switch.jsx';
import Tabs from '../components/Tabs.jsx';
import ModuleForm from '../components/ModuleForm.jsx';
import PermAlerts from '../components/PermAlerts.jsx';
import { useGuild } from './guildContext.js';

export function statusOf(m) {
  if (m.error) return 'error';
  if (m.available === false) return 'unavailable';
  if (m.enabled === true) return 'on';
  if (m.enabled === false) return 'off';
  return null;
}

const Row = memo(function Row({ m, base, busy, onToggle, t }) {
  const st = statusOf(m);
  const name = t(`m.${m.id}.name`);
  return (
    <li className="module-row">
      <Link className="main" to={`${base}/modules/${m.id}`}>
        <span className="row-title">{name}</span>
        <span className="desc" style={{ display: 'block' }}>{t(`m.${m.id}.desc`)}</span>
      </Link>
      {m.beta ? <span className={`badge ${m.beta.locked ? 'warn' : 'on'}`}>{t('ui.beta.badge')}</span> : null}
      {st ? <span className={`badge ${st === 'on' ? 'on' : st === 'unavailable' ? 'warn' : st === 'error' ? 'bad' : ''}`}>{t(`modules.status.${st}`)}</span> : null}
      {m.toggle && m.available !== false && !m.error && !m.beta?.locked ? (
        <Switch checked={m.enabled === true} disabled={busy} onChange={(next) => onToggle(m, next)} aria-label={t('modules.toggleLabel', { name })} />
      ) : null}
      <Icon name="chevron" size={18} className="chev" />
    </li>
  );
});

function General({ guildId }) {
  const { t } = useI18n();
  const mod = useAsync(() => api(`/guilds/${guildId}/modules/general`), [guildId], { cacheKey: `mod:${guildId}:general` });
  if (mod.status === 'loading') return <Loader message={t('loader.modules')} />;
  if (mod.status === 'error') return <ErrorState error={mod.error} text={(e) => errorText(t, e)} onRetry={() => mod.reload()} />;
  return (
    <>
      <div className="section-intro"><h2>{t('ui.general.title')}</h2><p className="muted">{t('ui.general.lead')}</p></div>
      <ModuleForm key="general" module={mod.data.module} name={t('m.general.name')} onSaved={(module) => mod.setData({ module })} />
    </>
  );
}

export default function Modules() {
  const { t } = useI18n();
  const { guildId, overview } = useGuild();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'general' ? 'general' : 'modules';
  const list = useAsync(() => api(`/guilds/${guildId}/modules`), [guildId], { cacheKey: `modules:${guildId}` });
  const [busy, setBusy] = useState(null);

  const setTab = (id) => setParams(id === 'general' ? { tab: 'general' } : {}, { replace: true });

  const modules = list.data?.modules;
  const toggle = useCallback(async (m, next) => {
    setBusy(m.id);
    const apply = (value) => list.setData({ modules: modules.map((x) => (x.id === m.id ? { ...x, enabled: value, values: { ...x.values, [m.toggle]: value } } : x)) });
    apply(next);
    try {
      const { module } = await api(`/guilds/${guildId}/modules/${m.id}`, { method: 'PATCH', body: { [m.toggle]: next } });
      list.setData({ modules: modules.map((x) => (x.id === m.id ? module : x)) });
      toast({ kind: next ? 'success' : 'delete', title: t(next ? 'ui.toast.toggledOn' : 'ui.toast.toggledOff', { name: t(`m.${m.id}.name`) }) });
    } catch (e) {
      apply(!next);
      toast({ kind: 'error', title: t('ui.toast.errorTitle'), body: errorText(t, e) });
    }
    setBusy(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guildId, modules, t]);

  const tabs = [{ id: 'modules', label: t('ui.tabs.modules') }, { id: 'general', label: t('ui.tabs.general'), dot: tab === 'general' }];

  let body;
  if (tab === 'general') body = <General guildId={guildId} />;
  else if (list.status === 'loading') body = <Loader message={t('loader.modules')} />;
  else if (list.status === 'error') body = <ErrorState error={list.error} text={(e) => errorText(t, e)} onRetry={() => list.reload()} />;
  else {
    const editable = (m) => m.writable || m.content;
    const web = modules.filter((m) => editable(m) && m.id !== 'general');
    const discord = modules.filter((m) => !editable(m));
    const base = `/g/${guildId}`;
    body = (
      <>
        <PermAlerts bot={overview.bot} compact />
        <section className="panel" aria-labelledby="web">
          <h2 id="web">{t('modules.web')}</h2>
          <ul className="list">{web.map((m) => <Row key={m.id} m={m} base={base} busy={busy === m.id} onToggle={toggle} t={t} />)}</ul>
        </section>
        <section className="panel" aria-labelledby="discord">
          <h2 id="discord">{t('modules.discord')}</h2>
          <p className="muted">{t('modules.discordHint')}</p>
          <ul className="list">
            {discord.map((m) => (
              <li key={m.id} className="module-row">
                <Link className="main" to={`${base}/modules/${m.id}`}>
                  <span className="row-title">{t(`m.${m.id}.name`)}</span>
                  <span className="desc" style={{ display: 'block' }}>{t(`m.${m.id}.desc`)}</span>
                </Link>
                <code className="module-cmd">{m.command}</code>
                <Icon name="chevron" size={18} className="chev" />
              </li>
            ))}
          </ul>
        </section>
      </>
    );
  }

  return (
    <>
      <div className="page-head"><div><h1>{t('modules.title')}</h1><p>{t('modules.lead')}</p></div></div>
      <Tabs items={tabs} value={tab} onChange={setTab} label={t('ui.tabs.aria')} idPrefix="mod" />
      <div id="mod-panel" role="tabpanel" aria-labelledby={`mod-${tab}`}>{body}</div>
    </>
  );
}
