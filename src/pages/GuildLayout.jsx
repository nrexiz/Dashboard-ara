import { useCallback, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { Loader, EmptyState } from '../components/Feedback.jsx';
import Shell, { LangButton } from '../components/Shell.jsx';
import { GuildContext } from './guildContext.js';


export default function GuildLayout() {
  const { guildId } = useParams();
  const { t } = useI18n();
  const overview = useAsync(() => api(`/guilds/${guildId}`), [guildId]);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    const started = Date.now();
    try {
      const data = await api(`/guilds/${guildId}/refresh`, { method: 'POST' });
      const wait = Math.max(0, 700 - (Date.now() - started));
      if (wait) await new Promise((r) => setTimeout(r, wait));
      overview.setData(data);
      return { ok: true };
    } catch (error) {
      return { ok: false, error };
    } finally {
      setRefreshing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guildId]);

  const value = useMemo(() => ({ guildId, overview: overview.data, guild: overview.data?.guild, refresh, refreshing }), [guildId, overview.data, refresh, refreshing]);

  if (overview.status === 'loading') return <Loader full message={t('loader.guild')} />;
  if (overview.status === 'error') {
    const e = overview.error;
    const map = { 403: ['forbidden', 'forbiddenBody'], 404: ['notFound', 'notFoundBody'], 400: ['notFound', 'notFoundBody'], 409: ['noBot', 'noBotBody'] };
    const [title, body] = map[e.status] || ['failed', 'failedBody'];
    return (
      <div className="page-narrow">
        <EmptyState
          title={t(`guild.${title}`)}
          image={e.status === 403 ? 'vermeil-wow' : 'vermeil-wink'}
          action={<div className="actions"><Link className="btn" to="/servers">{t('guild.toServers')}</Link>{e.status >= 500 || e.status === 0 ? <button type="button" className="btn outline" onClick={() => overview.reload()}>{t('common.retry')}</button> : null}<LangButton /></div>}
        >
          {e.status === 0 || e.status >= 500 ? errorText(t, e) : t(`guild.${body}`)}
        </EmptyState>
      </div>
    );
  }
  return <GuildContext.Provider value={value}><Shell /></GuildContext.Provider>;
}
