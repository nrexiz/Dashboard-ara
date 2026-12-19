import { useI18n } from '../i18n/index.jsx';

const hex = (n) => (Number.isInteger(n) ? `#${n.toString(16).padStart(6, '0')}` : null);

/** Tebal (**x**) dan kode (`x`) saja; teks lain apa adanya, tanpa HTML mentah. */
function Inline({ text }) {
  const parts = String(text).split(/(\*\*[^*\n]+\*\*|`[^`\n]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith('**') && p.endsWith('**') && p.length > 4) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith('`') && p.endsWith('`') && p.length > 2) return <code key={i}>{p.slice(1, -1)}</code>;
    return p;
  });
}

function Lines({ text }) {
  return String(text).split('\n').map((line, i) => {
    const head = /^(#{1,3})\s+(.*)$/.exec(line);
    return head ? <strong key={i} className="v2p-head">{head[2]}</strong> : <span key={i} className="v2p-line"><Inline text={line} /></span>;
  });
}

const labelsOf = (node) => {
  const out = [];
  const walk = (n) => {
    if (n?.type === 2 && n.label) out.push(n.label);
    for (const c of n?.components || []) walk(c);
    if (n?.accessory) walk(n.accessory);
  };
  walk(node);
  return out;
};

function Node({ node }) {
  if (node.type === 10) return <p className="v2p-text"><Lines text={node.content} /></p>;
  if (node.type === 14) return <hr className={`v2p-sep s${node.spacing === 2 ? 2 : 1}${node.divider === false ? ' hidden' : ''}`} />;
  if (node.type === 12) {
    const items = (node.items || []).filter((it) => it?.media?.url);
    return (
      <div className={`v2p-media n${Math.min(items.length, 4)}`}>
        {items.map((it, i) => <img key={i} src={it.media.url} alt={it.description || ''} loading="lazy" referrerPolicy="no-referrer" />)}
      </div>
    );
  }
  if (node.type === 17) {
    const accent = hex(node.accent_color);
    return (
      <div className="v2p-container" style={accent ? { borderLeftColor: accent } : undefined}>
        {(node.components || []).map((c, i) => <Node key={i} node={c} />)}
      </div>
    );
  }
  const labels = labelsOf(node);
  const own = node.type === 9 ? (node.components || []).filter((c) => c.type === 10) : [];
  return (
    <div className="v2p-locked" aria-hidden="true">
      {own.map((c, i) => <p key={i} className="v2p-text"><Lines text={c.content} /></p>)}
      {labels.length ? <div className="v2p-buttons">{labels.map((l, i) => <span key={i} className="v2p-btn">{l}</span>)}</div> : <span className="v2p-btn">{node.type === 3 ? '...' : ''}</span>}
    </div>
  );
}

export default function V2Preview({ value, emptyText }) {
  const { t } = useI18n();
  const list = Array.isArray(value) ? value : [];
  return (
    <div className="dc-preview v2p" role="group" aria-label={t('ui.v2.preview')}>
      {list.length ? list.map((n, i) => <Node key={i} node={n} />) : <p className="muted v2p-text">{emptyText || t('ui.preview.empty')}</p>}
    </div>
  );
}
