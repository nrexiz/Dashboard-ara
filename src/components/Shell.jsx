import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { GlassNav } from '@zakisheriff/liquid-glass';
import { useI18n } from '../i18n/index.jsx';
import { useSession } from '../api/session.jsx';
import { useGuild } from '../pages/guildContext.js';
import { GuildIcon, UserAvatar } from './Avatar.jsx';
import SearchBox from './SearchBox.jsx';
import Icon from './Icon.jsx';

const ITEMS = [
  { key: 'home', to: '', icon: 'home', end: true },
  { key: 'modules', to: 'modules', icon: 'modules' },
  { key: 'docs', to: 'docs', icon: 'docs' },
  { key: 'beta', to: 'beta', icon: 'beta' },
];

export function LangButton({ className = 'btn text sm' }) {
  const { t, toggle } = useI18n();
  return <button type="button" className={className} onClick={toggle} lang={t('common.language') === 'English' ? 'en' : 'id'}>{t('common.language')}</button>;
}

export default function Shell() {
  const { t } = useI18n();
  const { user, logout } = useSession();
  const { guild } = useGuild();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const base = `/g/${guild.id}`;

  const active = Math.max(0, ITEMS.findIndex((it) => (it.to ? pathname.startsWith(`${base}/${it.to}`) : pathname === base || pathname === `${base}/`)));

  return (
    <div className="app">
      <a className="skip" href="#main">{t('common.skip')}</a>
      <aside className="drawer">
        <div className="brand">ara</div>
        <Link className="guild-chip" to="/servers" aria-label={t('nav.switchServer')}>
          <GuildIcon guild={guild} />
          <span><strong>{guild.name}</strong><small>{t('nav.switchServer')}</small></span>
        </Link>
        <nav aria-label={t('nav.main')}>
          {ITEMS.map((it) => (
            <NavLink key={it.key} to={it.to ? `${base}/${it.to}` : base} end={it.end} className="nav-link">
              <Icon name={it.icon} /> {t(`nav.${it.key}`)}
            </NavLink>
          ))}
        </nav>
        <div className="foot">
          <div className="user-chip"><UserAvatar user={user} /><span>{user.globalName || user.username}</span></div>
          <div className="actions" style={{ margin: 0 }}>
            <button type="button" className="btn outline sm" onClick={logout}><Icon name="logout" size={18} /> {t('common.logout')}</button>
            <LangButton />
          </div>
        </div>
      </aside>

      <div>
        <header className="topbar">
          <Link className="guild" to="/servers"><GuildIcon guild={guild} size={32} /><span>{guild.name}</span></Link>
          <SearchBox base={base} />
          <span className="mobile-only"><LangButton /></span>
          <button type="button" className="btn text icon mobile-only" onClick={logout} aria-label={t('common.logout')}><Icon name="logout" /></button>
        </header>
        <main id="main" className="content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <div className="bottom-nav">
        <GlassNav
          activeIndex={active}
          onChange={(i) => navigate(ITEMS[i].to ? `${base}/${ITEMS[i].to}` : base)}
          aria-label={t('nav.mobile')}
          items={ITEMS.map((it) => ({ label: t(`nav.${it.key}`), icon: <Icon name={it.icon} /> }))}
        />
      </div>
    </div>
  );
}
