import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { Alert, ErrorState, Loader } from '../components/Feedback.jsx';
import ModuleForm from '../components/ModuleForm.jsx';
import ContentManager from '../components/ContentManager.jsx';
import Icon from '../components/Icon.jsx';
import Tabs from '../components/Tabs.jsx';
import { useGuild } from './guildContext.js';
import { statusOf } from './Modules.jsx';

function Collections({ ids, settings }) {
  const { t } = useI18n();
  const [cid, setCid] = useState(ids[0]);
  if (ids.length === 1 && !settings) return <ContentManager key={ids[0]} collection={ids[0]} />;
  const tabs = [...ids, ...(settings ? ['settings'] : [])].map((id) => ({ id, label: t(`ui.content.tabs.${id}`) }));
  return (
    <>
      <Tabs items={tabs} value={cid} onChange={setCid} label={t('ui.tabs.groups')} idPrefix="col" />
      <div id="col-panel" role="tabpanel" aria-labelledby={`col-${cid}`}>{cid === 'settings' ? settings : <ContentManager key={cid} collection={cid} />}</div>
    </>
  );
}

function Crumbs({ guildId, name }) {
  const { t } = useI18n();
  return (
    <nav className="crumbs" aria-label={t('ui.crumb.aria')}>
      <ol>
        <li><Link to={`/g/${guildId}/modules`}>{t('ui.crumb.modules')}</Link></li>
        <li><a href="#info">{name}</a></li>
        <li><a href="#command" aria-current="location">{t('ui.crumb.command')}</a></li>
      </ol>
    </nav>
  );
}

export default function ModuleEditor() {
  const { moduleId } = useParams();
  const { t } = useI18n();
  const { guildId } = useGuild();
  const mod = useAsync(() => api(`/guilds/${guildId}/modules/${moduleId}`), [guildId, moduleId], { cacheKey: `mod:${guildId}:${moduleId}` });

  const name = t.has(`m.${moduleId}.name`) ? t(`m.${moduleId}.name`) : moduleId;
  if (mod.status === 'loading') return <Loader message={t('loader.modules')} />;
  if (mod.status === 'error') return <ErrorState error={mod.error} text={(e) => errorText(t, e)} onRetry={() => mod.reload()} />;

  const m = mod.data.module;
  const st = statusOf(m);
  const collections = m.content ? [].concat(m.content) : [];

  return (
    <>
      <Crumbs guildId={guildId} name={name} />
      <div className="page-head"><div><h1>{t(m.writable ? 'modules.editorTitle' : 'm.' + moduleId + '.name', { name })}</h1><p>{t(`m.${moduleId}.desc`)}</p></div></div>

      <section className="panel info-panel" id="info" aria-labelledby="info-h">
        <h2 id="info-h">{t('ui.info.title')}</h2>
        {m.beta ? (
          <Alert kind={m.beta.locked ? 'warn' : 'ok'} title={t(m.beta.locked ? 'ui.beta.lockedTitle' : 'ui.beta.activeTitle')}>
            {t(m.beta.locked ? 'ui.beta.lockedBody' : 'ui.beta.activeBody')} <Link to={`/g/${guildId}/beta`}>{t('ui.beta.open')}</Link>
          </Alert>
        ) : null}
        <dl className="info-dl">
          {st ? <div><dt>{t('ui.info.status')}</dt><dd><span className={`badge ${st === 'on' ? 'on' : st === 'unavailable' ? 'warn' : st === 'error' ? 'bad' : ''}`}>{t(`modules.status.${st}`)}</span></dd></div> : null}
          {m.command ? <div><dt>{t('ui.info.commandLabel')}</dt><dd><code>{m.command}</code></dd></div> : null}
          <div><dt>{t('nav.docs')}</dt><dd><Link className="btn text sm" to={`/g/${guildId}/docs?tab=commands`}>{t('ui.info.docs')} <Icon name="chevron" size={16} /></Link></dd></div>
        </dl>
      </section>

      <section id="command" className="cmd-section" aria-label={t('ui.crumb.command')}>
        {collections.length ? (
          <Collections
            key={m.id} ids={collections}
            settings={m.writable ? <ModuleForm key={m.id} module={m} name={name} onSaved={(module) => mod.setData({ module })} /> : null}
          />
        ) : m.writable ? (
          <ModuleForm key={m.id} module={m} name={name} onSaved={(module) => mod.setData({ module })} />
        ) : (
          <div className="panel">
            <h2>{t('modules.discordCmd')}</h2>
            <p className="muted">{t('ui.editor.noSettings')}</p>
            <p><code>{m.command}</code></p>
          </div>
        )}
      </section>
    </>
  );
}
