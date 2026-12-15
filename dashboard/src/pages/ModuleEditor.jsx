import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { ErrorState, Loader } from '../components/Feedback.jsx';
import ModuleForm from '../components/ModuleForm.jsx';
import ContentManager from '../components/ContentManager.jsx';
import { useGuild } from './guildContext.js';

export default function ModuleEditor() {
  const { moduleId } = useParams();
  const { t } = useI18n();
  const { guildId } = useGuild();
  const mod = useAsync(() => api(`/guilds/${guildId}/modules/${moduleId}`), [guildId, moduleId], { cacheKey: `mod:${guildId}:${moduleId}` });

  const name = t.has(`m.${moduleId}.name`) ? t(`m.${moduleId}.name`) : moduleId;
  if (mod.status === 'loading') return <Loader message={t('loader.modules')} />;
  if (mod.status === 'error') return <ErrorState error={mod.error} text={(e) => errorText(t, e)} onRetry={() => mod.reload()} />;

  const m = mod.data.module;
  const back = <p className="breadcrumb"><Link to={`/g/${guildId}/modules`}>{t('modules.title')}</Link> / {name}</p>;

  return (
    <>
      {back}
      <div className="page-head"><div><h1>{t(m.writable ? 'modules.editorTitle' : 'm.' + moduleId + '.name', { name })}</h1><p>{t(`m.${moduleId}.desc`)}</p></div></div>
      {m.writable ? (
        <ModuleForm key={m.id} module={m} name={name} onSaved={(module) => mod.setData({ module })} />
      ) : m.content ? (
        <ContentManager key={m.content} collection={m.content} />
      ) : (
        <section className="panel">
          <h2>{t('modules.discordCmd')}</h2>
          <p className="muted">{t('ui.editor.noSettings')}</p>
          <p><code>{m.command}</code></p>
          <div className="actions"><Link className="btn tonal" to={`/g/${guildId}/docs?tab=commands`}>{t('modules.docsLink')}</Link></div>
        </section>
      )}
      {(m.writable || m.content) && m.command ? <p className="help">{t('modules.discordCmd')}: <code>{m.command}</code></p> : null}
    </>
  );
}
