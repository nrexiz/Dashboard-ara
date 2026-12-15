import { lazy, Suspense } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { useI18n } from './i18n/index.jsx';
import { useSession } from './api/session.jsx';
import { Loader } from './components/Feedback.jsx';
import { LangButton } from './components/Shell.jsx';
import Login from './pages/Login.jsx';
import Servers from './pages/Servers.jsx';
import GuildLayout from './pages/GuildLayout.jsx';
import Home from './pages/Home.jsx';
import Modules from './pages/Modules.jsx';
import ModuleEditor from './pages/ModuleEditor.jsx';
const Docs = lazy(() => import('./pages/Docs.jsx'));
const Beta = lazy(() => import('./pages/Beta.jsx'));
import NotFound from './pages/NotFound.jsx';

function RequireAuth() {
  const { t } = useI18n();
  const { status } = useSession();
  const { pathname, search } = useLocation();
  if (status === 'loading') return <Loader full message={t('loader.session')} />;
  if (status === 'anon') return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  return <Outlet />;
}

/** Docs tanpa login: tidak memuat data server atau bot. */
function PublicDocs() {
  const { t } = useI18n();
  const { status } = useSession();
  return (
    <div style={{ width: 'min(100%, 960px)', margin: '0 auto', padding: 'var(--s5) var(--s4) var(--s8)' }}>
      <header className="actions" style={{ justifyContent: 'space-between', alignItems: 'center', marginTop: 0, marginBottom: 'var(--s6)' }}>
        <strong className="brand">ara</strong>
        <div className="actions" style={{ margin: 0 }}>
          <Link className="btn tonal sm" to={status === 'authed' ? '/servers' : '/login'}>{status === 'authed' ? t('notfound.home') : t('login.button')}</Link>
          <LangButton />
        </div>
      </header>
      <main id="main"><Suspense fallback={<Loader message={t('loader.docs')} />}><Docs /></Suspense></main>
    </div>
  );
}

export default function App() {
  const { t } = useI18n();
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/docs" element={<PublicDocs />} />
      <Route element={<RequireAuth />}>
        <Route path="/" element={<Navigate to="/servers" replace />} />
        <Route path="/servers" element={<Servers />} />
        <Route path="/g/:guildId" element={<GuildLayout />}>
          <Route index element={<Home />} />
          <Route path="modules" element={<Modules />} />
          <Route path="modules/:moduleId" element={<ModuleEditor />} />
          <Route path="docs" element={<Suspense fallback={<Loader message={t('loader.docs')} />}><Docs /></Suspense>} />
          <Route path="beta" element={<Suspense fallback={<Loader message={t('loader.beta')} />}><Beta /></Suspense>} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
