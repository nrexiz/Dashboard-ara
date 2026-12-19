import { useI18n } from '../i18n/index.jsx';
import Icon from './Icon.jsx';

const hex = (n) => (Number.isInteger(n) ? `#${n.toString(16).padStart(6, '0')}` : '#5865f2');

function StreakCard({ theme, fire, avatar }) {
  const { t } = useI18n();
  const name = (v) => (t.has(`f.streak.card_default.theme.${v}`) ? t(`f.streak.card_default.theme.${v}`) : v);
  return (
    <>
      <div className={`sc-card sc-${theme || 'simple'}`} data-fire={fire || 'tiktok'} role="img" aria-label={`${t('ui.preview.streak.label')}: ${name(theme)}`}>
        <svg className="sc-defs" width="0" height="0" aria-hidden="true" focusable="false">
          <defs><linearGradient id="sc-rainbow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5f6d" /><stop offset=".35" stopColor="#ffc371" /><stop offset=".65" stopColor="#5be7a9" /><stop offset="1" stopColor="#5b8cff" /></linearGradient></defs>
        </svg>
        <div className="sc-top">
          {avatar ? <span className="sc-avatar" aria-hidden="true" /> : null}
          <span className="sc-pair">{t('ui.preview.streak.pair')}</span>
        </div>
        <div className="sc-main">
          <span className="sc-flame" aria-hidden="true"><Icon name="flame" size={44} /></span>
          <span className="sc-count">12</span>
          <span className="sc-unit">{t('ui.preview.streak.days')}</span>
        </div>
        <span className="sc-theme">{name(theme)}</span>
      </div>
      <p className="help">{t('ui.preview.streak.sample')}</p>
    </>
  );
}

function MessagePreview({ type, text, embed }) {
  const { t } = useI18n();
  if (type === 'embed' && embed && (embed.title || embed.description || embed.image)) {
    return (
      <div className="dc-preview">
        <div className="dc-embed" style={{ borderLeftColor: hex(embed.color) }}>
          {embed.title ? <strong>{embed.title}</strong> : null}
          {embed.description ? <p>{embed.description}</p> : null}
          {embed.image ? <img src={embed.image} alt="" loading="lazy" referrerPolicy="no-referrer" /> : null}
          {embed.footer ? <small className="muted">{embed.footer}</small> : null}
        </div>
      </div>
    );
  }
  if (type === 'text' && text) return <div className="dc-preview"><p className="dc-text">{text}</p></div>;
  return <p className="muted">{t('ui.preview.empty')}</p>;
}

/** Pratinjau per modul dan kelompok tab. Mengembalikan null bila tidak ada yang perlu dipratinjau. */
export default function ModulePreview({ moduleId, group, draft }) {
  const { t } = useI18n();
  let body = null;
  if (moduleId === 'streak' && group === 'card') {
    body = <StreakCard theme={draft['card_default.theme']} fire={draft['card_default.fire_mode']} avatar={draft['card_default.avatar']} />;
  } else if (moduleId === 'welcome' && group === 'message' && draft.message_type !== 'v2') {
    body = (
      <MessagePreview
        type={draft.message_type} text={draft.text_content}
        embed={{ title: draft['embed.title'], description: draft['embed.description'], color: draft['embed.color'], footer: draft['embed.footer'], image: draft['embed.image'] }}
      />
    );
  } else if (moduleId === 'boost' && group === 'message' && draft['boost_message.type'] !== 'v2') {
    body = (
      <MessagePreview
        type={draft['boost_message.type']} text={draft['boost_message.text']}
        embed={{
          title: draft['boost_message.embed.title'], description: draft['boost_message.embed.description'], color: draft['boost_message.embed.color'],
          footer: draft['boost_message.embed.footer'], image: draft['boost_message.embed.image'],
        }}
      />
    );
  }
  if (!body) return null;
  return (
    <section className="panel preview-panel" aria-label={t('ui.preview.title')}>
      <h3 className="section-title">{t('ui.preview.title')}</h3>
      {body}
      <p className="help">{t('ui.preview.note')}</p>
    </section>
  );
}
