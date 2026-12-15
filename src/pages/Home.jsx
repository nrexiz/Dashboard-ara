import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { Alert, Loader, useToast } from '../components/Feedback.jsx';
import Icon from '../components/Icon.jsx';
import PermAlerts from '../components/PermAlerts.jsx';
import { useGuild } from './guildContext.js';

export default function Home() {
  const { t, lang } = useI18n();
  const { guildId, overview, refresh, refreshing } = useGuild();
  const toast = useToast();
  const audit = useAsync(() => api(`/guilds/${guildId}/audit`), [guildId, overview.fetchedAt]);
  const [error, setError] = useState(null);

  const doRefresh = async () => {
    setError(null);
    const r = await refresh();
    if (r.ok) toast({ kind: 'success', title: t('ui.toast.refreshedTitle'), body: t('home.refreshed') }); else setError(r.error);
  };

  if (refreshing) return <Loader message={t('loader.refresh')} />;

  const { guild, bot } = overview;
  const time = new Intl.DateTimeFormat(lang, { timeStyle: 'medium' }).format(new Date(overview.fetchedAt));

  return (
    <>
      <div className="page-head">
        <div><h1>{t('home.title')}</h1><p>{t('home.lead')}</p></div>
        <div>
          <button type="button" className="btn tonal" onClick={doRefresh}><Icon name="refresh" size={18} /> {t('home.refresh')}</button>
          <p className="help" style={{ margin: 'var(--s2) 0 0', textAlign: 'right' }}>{t('home.loadedAt', { time })}</p>
        </div>
      </div>

      {error ? <Alert kind="warn">{errorText(t, error)}</Alert> : null}

      <section className="panel" aria-labelledby="facts">
        <h2 id="facts">{guild.name}</h2>
        <dl className="facts">
          <div><dt>{t('home.facts.roles')}</dt><dd>{guild.roleCount}</dd></div>
          <div><dt>{t('home.facts.channels')}</dt><dd>{guild.channelCount}</dd></div>
          {guild.memberCount != null ? <div><dt>{t('home.facts.members')}</dt><dd>{guild.memberCount}</dd></div> : null}
          <div><dt>{t('home.facts.botRole')}</dt><dd style={{ fontSize: '1.1rem' }}>{bot.highestRole?.name ?? '-'}</dd></div>
        </dl>
      </section>

      <section aria-labelledby="perms" className="perm-section">
        <h2 id="perms" className="sr-only">{t('home.perms.title')}</h2>
        <PermAlerts bot={bot} showOk />
        <p className="help">{t('home.perms.hint')}</p>
      </section>

      <section className="panel" aria-labelledby="next">
        <h2 id="next">{t('home.next.title')}</h2>
        <div className="actions" style={{ marginTop: 0 }}>
          <Link className="btn" to={`/g/${guildId}/modules`}>{t('home.next.modules')}</Link>
          <Link className="btn tonal" to={`/g/${guildId}/docs`}>{t('home.next.docs')}</Link>
          <Link className="btn tonal" to={`/g/${guildId}/beta`}>{t('home.next.beta')}</Link>
        </div>
      </section>

      <section className="panel" aria-labelledby="audit">
        <h2 id="audit">{t('home.audit.title')}</h2>
        {audit.status === 'ready' && !audit.data.items.length ? <p className="muted">{t('home.audit.empty')}</p> : null}
        {audit.status === 'ready' && audit.data.items.length ? (
          <ul className="list">
            {audit.data.items.map((a, i) => {
              const name = t.has(`m.${a.module}.name`) ? t(`m.${a.module}.name`) : t('nav.beta');
              const fields = Object.keys(a.changes).map((k) => (t.has(`f.${a.module}.${k}.label`) ? t(`f.${a.module}.${k}.label`) : k)).join(', ');
              return (
                <li key={`${a.at}-${i}`} className="module-row">
                  <div className="main">
                    <div className="row-title">{name}: {a.module === 'beta' ? t('home.audit.created') : fields}</div>
                    <div className="desc">{t('home.audit.by', { name: a.userName || a.userId })}, {new Intl.DateTimeFormat(lang, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(a.at))}</div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </>
  );
}
