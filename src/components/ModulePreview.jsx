import { useI18n } from '../i18n/index.jsx';

const hex = (n) => (Number.isInteger(n) ? `#${n.toString(16).padStart(6, '0')}` : '#5865f2');

/** Gambar dibuat dari renderer asli bot (scripts/streakPreviewImages.js) dengan user a dan user b. */
function StreakCard({ theme, fire, avatar }) {
  const { t, lang } = useI18n();
  const mode = fire === 'rainbow' ? 'rainbow' : 'tiktok';
  const th = ['simple', 'gradient', 'cyberpunk', 'pixel'].includes(theme) ? theme : 'simple';
  const name = t.has(`f.streak.card_default.theme.${th}`) ? t(`f.streak.card_default.theme.${th}`) : th;
  const flame = t(`f.streak.card_default.fire_mode.${mode}`);
  return (
    <>
      <img
        className="sc-img" width="1232" height="406" decoding="async"
        src={`/streak-preview/${th}-${mode}-${avatar ? 'avatar' : 'noavatar'}-${lang === 'en' ? 'en' : 'id'}.webp`}
        alt={t('ui.preview.streak.alt', { theme: name, mode: flame })}
      />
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
  let note = true;
  if (moduleId === 'streak' && group === 'card') {
    body = <StreakCard theme={draft['card_default.theme']} fire={draft['card_default.fire_mode']} avatar={draft['card_default.avatar']} />;
    note = false;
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
      {note ? <p className="help">{t('ui.preview.note')}</p> : null}
    </section>
  );
}
