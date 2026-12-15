import { useState } from 'react';
import { api, ApiError, errorText } from '../api/client.js';
import { useAsync } from '../hooks.js';
import { useI18n } from '../i18n/index.jsx';
import { Alert, ErrorState, Loader, useToast } from '../components/Feedback.jsx';
import { useGuild } from './guildContext.js';

const KEY_RE = /^BETA-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}$/;

export default function Beta() {
  const { t, lang } = useI18n();
  const { guildId } = useGuild();
  const toast = useToast();
  const status = useAsync(() => api(`/guilds/${guildId}/beta`), [guildId]);
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (status.status === 'loading') return <Loader message={t('loader.beta')} />;
  if (status.status === 'error') return <ErrorState error={status.error} text={(e) => errorText(t, e)} onRetry={() => status.reload()} />;

  const data = status.data;
  const date = (iso) => new Intl.DateTimeFormat(lang, { dateStyle: 'long' }).format(new Date(iso));
  const normalized = key.trim().toUpperCase();
  const valid = KEY_RE.test(normalized);

  const errMessage = (e) => {
    if (e instanceof ApiError && t.has(`beta.err.${e.code}`)) return t(`beta.err.${e.code}`, { s: e.data?.retryAfterSec ?? '' });
    return errorText(t, e);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!valid || busy) return;
    setBusy(true); setError(null);
    try {
      const next = await api(`/guilds/${guildId}/beta/activate`, { method: 'POST', body: { key: normalized } });
      status.setData(next);
      setKey('');
      toast(t('beta.done'));
    } catch (err) {
      setError(err);
    }
    setBusy(false);
  };

  return (
    <>
      <div className="page-head"><div><h1>{t('beta.title')}</h1><p>{t('beta.lead')}</p></div></div>

      <div className="two-col">
        <section className="panel" aria-labelledby="how">
          <h2 id="how">{t('beta.howTitle')}</h2>
          <ol className="steps">{t('beta.steps').map((s) => <li key={s}><span>{s}</span></li>)}</ol>
        </section>

        <section className="panel" aria-labelledby="state">
          <h2 id="state">{t('beta.statusTitle')}</h2>
          {!data.available ? <Alert kind="warn">{t('beta.offline')}</Alert> : (
            <>
              <p><span className={`badge ${data.active ? 'on' : ''}`}>{data.active ? t('beta.active') : t('beta.inactive')}</span></p>
              {data.keys.length ? (
                <ul className="list">
                  {data.keys.map((k) => (
                    <li key={k.key} style={{ padding: 'var(--s3) 0' }}>
                      <code>{k.key}</code>
                      <p className="help" style={{ margin: 'var(--s1) 0 0' }}>
                        {t('beta.slots', { used: k.slotsUsed, max: k.slotsMax })}. {t('beta.expires', { date: date(k.expiresAt) })}.{k.activatedByMe ? ` ${t('beta.byMe')}.` : ''}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          )}
        </section>
      </div>

      {data.available ? (
        <form className="panel" onSubmit={submit} noValidate>
          <h2>{t('beta.formTitle')}</h2>
          {error ? <Alert kind="bad">{errMessage(error)}</Alert> : null}
          <div className="field">
            <label htmlFor="beta-key">{t('beta.keyLabel')}</label>
            <input
              id="beta-key" className="input mono" type="text" value={key} maxLength={19} spellCheck={false} autoComplete="off" autoCapitalize="characters"
              placeholder="BETA-XXXX-XXXX-XXXX" aria-describedby="beta-key-help" aria-invalid={!!key && !valid}
              onChange={(e) => { setKey(e.target.value); setError(null); }}
            />
            <p className="help" id="beta-key-help">{t('beta.keyHelp')}</p>
            {key && !valid ? <p className="field-error">{t('beta.err.key_invalid')}</p> : null}
          </div>
          <div className="actions"><button className="btn" type="submit" disabled={!valid || busy}>{t('beta.submit')}</button></div>
        </form>
      ) : null}
    </>
  );
}
