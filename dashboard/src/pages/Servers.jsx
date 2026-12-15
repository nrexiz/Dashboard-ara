import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorText, ApiError } from '../api/client.js';
import { useSession } from '../api/session.jsx';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { GuildIcon, UserAvatar } from '../components/Avatar.jsx';
import { Alert, EmptyState, ErrorState, Loader } from '../components/Feedback.jsx';
import { LangButton } from '../components/Shell.jsx';
import Icon from '../components/Icon.jsx';

export default function Servers() {
  const { t } = useI18n();
  const { user, logout } = useSession();
  const list = useAsync(() => api('/guilds'), []);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);

  const sync = async () => {
    setSyncing(true); setSyncError(null);
    try { list.setData(await api('/guilds/sync', { method: 'POST' })); } catch (e) { setSyncError(e); }
    setSyncing(false);
  };

  const guilds = list.data?.guilds || [];
  const withBot = guilds.filter((g) => g.botPresent);
  const without = guilds.filter((g) => !g.botPresent);

  return (
    <main className="page-narrow">
      <div className="topbar" style={{ position: 'static', background: 'none', border: 0, padding: 0, marginBottom: 'var(--s5)' }}>
        <strong className="mono" style={{ marginRight: 'auto', fontSize: '1.2rem' }}>ara</strong>
        <div className="user-chip"><UserAvatar user={user} /><span>{user.globalName || user.username}</span></div>
        <LangButton />
        <button type="button" className="btn outline sm" onClick={logout}><Icon name="logout" size={18} /> {t('common.logout')}</button>
      </div>

      <div className="page-head">
        <div><h1>{t('servers.title')}</h1><p>{t('servers.lead')}</p></div>
        <button type="button" className="btn tonal" onClick={sync} disabled={syncing || list.status !== 'ready'}><Icon name="refresh" size={18} /> {t('servers.sync')}</button>
      </div>

      {syncError ? <Alert kind="warn">{errorText(t, syncError instanceof ApiError ? syncError : new ApiError(0, 'unknown'))}</Alert> : null}
      {list.status === 'loading' || syncing ? <Loader message={t('loader.servers')} /> : null}
      {list.status === 'error' ? <ErrorState error={list.error} text={(e) => errorText(t, e)} onRetry={() => list.reload()} /> : null}

      {list.status === 'ready' && !syncing ? (
        <>
          {!guilds.length ? <EmptyState title={t('servers.empty')}>{t('servers.emptyBody')}</EmptyState> : null}
          {withBot.length ? (
            <section aria-labelledby="with-bot">
              <h2 id="with-bot">{t('servers.withBot')}</h2>
              <ul className="server-list">
                {withBot.map((g) => (
                  <li key={g.id} className="server-row">
                    <Link className="main" to={`/g/${g.id}`} aria-label={t('servers.choose', { name: g.name })}>
                      <GuildIcon guild={g} />
                      <span><span className="row-title">{g.name}</span>{g.owner ? <small className="muted"> {t('servers.owner')}</small> : null}</span>
                    </Link>
                    <Icon name="chevron" />
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {without.length ? (
            <section aria-labelledby="no-bot">
              <h2 id="no-bot">{t('servers.withoutBot')}</h2>
              <ul className="server-list">
                {without.map((g) => (
                  <li key={g.id} className="server-row">
                    <GuildIcon guild={g} />
                    <span className="row-title" style={{ flex: 1 }}>{g.name}</span>
                    <a className="btn tonal sm" href={g.inviteUrl} target="_blank" rel="noopener noreferrer">{t('servers.invite')} <Icon name="external" size={16} /></a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </main>
  );
}
