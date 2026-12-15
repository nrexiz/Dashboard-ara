import { useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { GlassCard } from '@zakisheriff/liquid-glass';
import { useI18n } from '../i18n/index.jsx';
import { useSession } from '../api/session.jsx';
import { Alert, Loader } from '../components/Feedback.jsx';
import { LangButton } from '../components/Shell.jsx';

const NEXT_RE = /^\/(?!\/)[A-Za-z0-9\-_/]{0,200}$/;

export default function Login() {
  const { t } = useI18n();
  const { status, expired } = useSession();
  const [params] = useSearchParams();
  const [redirecting, setRedirecting] = useState(false);

  const next = params.get('next');
  const safeNext = next && NEXT_RE.test(next) ? next : '/servers';
  const error = params.get('error');

  if (status === 'authed') return <Navigate to={safeNext} replace />;
  if (redirecting) return <Loader full message={t('loader.login')} />;

  const go = () => {
    setRedirecting(true);
    window.location.assign(`/api/auth/login?next=${encodeURIComponent(safeNext)}`);
  };

  return (
    <main className="login">
      <img className="mascot" src="/img/vermeil.webp" alt="" width="640" height="640" />
      <GlassCard className="login-card">
        <div>
          <h1>{t('login.title')}</h1>
          <p className="muted" style={{ marginTop: 'var(--s3)' }}>{t('login.lead')}</p>
        </div>
        {expired && !error ? <Alert kind="warn">{t('login.expired')}</Alert> : null}
        {error ? <Alert kind="bad">{t(`login.error.${['state', 'denied', 'code', 'exchange', 'upstream'].includes(error) ? error : 'exchange'}`)}</Alert> : null}
        <button type="button" className="btn discord-btn" onClick={go}>{t('login.button')}</button>
        <ul>{t('login.points').map((p) => <li key={p}>{p}</li>)}</ul>
        <div className="actions" style={{ margin: 0 }}>
          <Link to="/docs" className="btn text sm">{t('login.docsLink')}</Link>
          <LangButton />
        </div>
      </GlassCard>
    </main>
  );
}
