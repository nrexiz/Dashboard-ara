import { useState } from 'react';
import { Link } from 'react-router-dom';
import { GlassSwitch } from '@zakisheriff/liquid-glass';
import { api, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { ErrorState, Loader, useToast } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import { useGuild } from './guildContext.js';

/** Field boolean yang menjadi tombol aktif/nonaktif di daftar. */
export const PRIMARY = { welcome: 'enabled', joingate: 'enabled', leveling: 'enabled', automod: 'enabled', boost: 'custom_role_enabled' };

export function statusOf(m) {
  if (m.error) return 'error';
  if (m.available === false) return 'unavailable';
  if (m.enabled === true) return 'on';
  if (m.enabled === false) return 'off';
  return null;
}

export default function Modules() {
  const { t } = useI18n();
  const { guildId } = useGuild();
  const toast = useToast();
  const list = useAsync(() => api(`/guilds/${guildId}/modules`), [guildId]);
  const [busy, setBusy] = useState(null);

  if (list.status === 'loading') return <Loader message={t('loader.modules')} />;
  if (list.status === 'error') return <ErrorState error={list.error} text={(e) => errorText(t, e)} onRetry={() => list.reload()} />;

  const modules = list.data.modules;
  const web = modules.filter((m) => m.writable);
  const discord = modules.filter((m) => !m.writable);

  const toggle = async (m, next) => {
    setBusy(m.id);
    try {
      const { module } = await api(`/guilds/${guildId}/modules/${m.id}`, { method: 'PATCH', body: { [PRIMARY[m.id]]: next } });
      list.setData({ modules: modules.map((x) => (x.id === m.id ? module : x)) });
      toast(t('modules.saved', { name: t(`m.${m.id}.name`) }));
    } catch (e) {
      toast(errorText(t, e));
    }
    setBusy(null);
  };

  return (
    <>
      <div className="page-head"><div><h1>{t('modules.title')}</h1><p>{t('modules.lead')}</p></div></div>

      <section className="panel" aria-labelledby="web">
        <h2 id="web">{t('modules.web')}</h2>
        <ul className="list">
          {web.map((m) => {
            const st = statusOf(m);
            const key = PRIMARY[m.id];
            return (
              <li key={m.id} className="module-row">
                <Link className="main" to={`/g/${guildId}/modules/${m.id}`}>
                  <span className="row-title">{t(`m.${m.id}.name`)}</span>
                  <span className="desc" style={{ display: 'block' }}>{t(`m.${m.id}.desc`)}</span>
                </Link>
                <Icon name="chevron" size={18} className="chev" />
                {st ? <span className={`badge ${st === 'on' ? 'on' : st === 'unavailable' ? 'warn' : st === 'error' ? 'bad' : ''}`}>{t(`modules.status.${st}`)}</span> : null}
                {key && m.available !== false && !m.error ? (
                  <GlassSwitch
                    checked={m.values?.[key] === true}
                    disabled={busy === m.id}
                    onChange={(next) => toggle(m, next)}
                    aria-label={t('modules.toggleLabel', { name: t(`m.${m.id}.name`) })}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="panel" aria-labelledby="discord">
        <h2 id="discord">{t('modules.discord')}</h2>
        <p className="muted">{t('modules.discordHint')}</p>
        <ul className="list">
          {discord.map((m) => (
            <li key={m.id} className="module-row">
              <Link className="main" to={`/g/${guildId}/modules/${m.id}`}>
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
