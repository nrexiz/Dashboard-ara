import { useI18n } from '../i18n/index.jsx';

const label = (flag) => flag.replace(/([a-z])([A-Z])/g, '$1 $2');

const ICON = {
  warn: 'M12 4 3 20h18zM12 10v4M12 17h.01',
  ok: 'm5 12.5 4.5 4.5L19 7.5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
};

export function AlertCard({ kind = 'warn', title, children, className = '' }) {
  return (
    <div className={`perm-alert ${kind} ${className}`} role={kind === 'warn' ? 'alert' : 'status'}>
      <span className="pa-icon" aria-hidden="true">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={ICON[kind] || ICON.info} /></svg>
      </span>
      <div className="pa-body"><strong>{title}</strong><div>{children}</div></div>
    </div>
  );
}

/**
 * Peringatan izin bot yang hilang.
 * - Tanpa `needs`: semua izin yang hilang (Beranda).
 * - Dengan `needs`: hanya izin yang dibutuhkan modul itu.
 */
export default function PermAlerts({ bot, needs, showOk = false, compact = false }) {
  const { t } = useI18n();
  if (!bot) return null;
  const missing = bot.administrator ? [] : (bot.missing || []).filter((m) => !needs || needs.includes(m.flag));

  if (!missing.length) {
    return showOk ? <AlertCard kind="ok" title={t('ui.alerts.okTitle')}>{t(needs ? 'ui.alerts.okBody' : 'home.perms.ok')}</AlertCard> : null;
  }
  return (
    <section className="perm-alerts" aria-label={t('ui.alerts.region')}>
      <AlertCard kind="warn" title={needs ? t('ui.alerts.moduleTitle') : t('ui.alerts.missingTitle')}>
        <p>{needs ? t('ui.alerts.moduleBody', { perms: missing.map((m) => label(m.flag)).join(', ') }) : t('ui.alerts.missingBody', { n: missing.length })}</p>
        {!needs && !compact ? (
          <ul>{missing.map((m) => <li key={m.flag}><b>{label(m.flag)}</b> <span>{t.has(`perm.${m.flag}`) ? t(`perm.${m.flag}`) : m.why}</span></li>)}</ul>
        ) : null}
        {compact ? <p className="pa-flags">{missing.map((m) => label(m.flag)).join(', ')}</p> : null}
        <p className="pa-how">{t('ui.alerts.howTo')}</p>
      </AlertCard>
      {needs && missing.some((m) => m.flag === 'ManageRoles') ? <AlertCard kind="info" title={t('ui.alerts.hierarchyTitle')}>{t('ui.alerts.hierarchyBody')}</AlertCard> : null}
    </section>
  );
}
