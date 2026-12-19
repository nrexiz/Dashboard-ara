import { useI18n } from '../i18n/index.jsx';
import Icon from './Icon.jsx';
import Switch from './Switch.jsx';
import V2Preview from './V2Preview.jsx';

const KIND_BY_TYPE = { 10: 'text', 12: 'media', 14: 'separator', 17: 'container' };
const isLinkRow = (n) => n?.type === 1 && Array.isArray(n.components) && n.components.length > 0 && n.components.every((b) => b?.type === 2 && b.style === 5);
const kindOf = (n) => (isLinkRow(n) ? 'row' : KIND_BY_TYPE[n?.type] || 'locked');
const BLANK = {
  text: () => ({ type: 10, content: '' }),
  media: () => ({ type: 12, items: [{ media: { url: '' } }] }),
  separator: () => ({ type: 14, divider: true, spacing: 1 }),
  container: () => ({ type: 17, components: [] }),
  row: () => ({ type: 1, components: [{ type: 2, style: 5, label: '', url: '' }] }),
};
const countNodes = (list) => list.reduce((n, c) => n + 1 + (c?.type === 17 || c?.type === 1 ? countNodes(c.components || []) : 0), 0);
const toHex = (n) => `#${Number(n ?? 0).toString(16).padStart(6, '0')}`;
const move = (list, i, d) => { const j = i + d; if (j < 0 || j >= list.length) return list; const c = list.slice(); [c[i], c[j]] = [c[j], c[i]]; return c; };

/** Edit terbatas untuk komponen interaktif tersimpan: label, gaya, status tombol, dan teks Section. */
function Interactive({ node, onChange, disabled, uid }) {
  const { t } = useI18n();
  if (node.type === 1 || node.type === 9) {
    const kids = (node.components || []).map((c, i) => (
      <Interactive key={i} node={c} uid={`${uid}-${i}`} disabled={disabled} onChange={(next) => onChange({ ...node, components: node.components.map((x, j) => (j === i ? next : x)) })} />
    ));
    return (
      <>
        {kids}
        {node.accessory ? <Interactive node={node.accessory} uid={`${uid}-a`} disabled={disabled} onChange={(next) => onChange({ ...node, accessory: next })} /> : null}
      </>
    );
  }
  if (node.type === 10) {
    return (
      <div className="field">
        <label htmlFor={`${uid}-x`}>{t('ui.v2.sectionText')}</label>
        <textarea id={`${uid}-x`} className="input textarea" rows={3} maxLength={4000} value={node.content || ''} disabled={disabled} onChange={(e) => onChange({ ...node, content: e.target.value })} />
      </div>
    );
  }
  if (node.type === 2) {
    const recolor = [1, 2, 3, 4].includes(node.style);
    return (
      <div className="v2e-item">
        <div className="field">
          <label htmlFor={`${uid}-l`}>{t('ui.v2.btnLabel')}</label>
          <input id={`${uid}-l`} className="input" type="text" maxLength={80} value={node.label || ''} disabled={disabled} onChange={(e) => onChange({ ...node, label: e.target.value })} />
        </div>
        {recolor ? (
          <div className="field">
            <label htmlFor={`${uid}-s`}>{t('ui.v2.btnStyle')}</label>
            <select id={`${uid}-s`} className="input" value={node.style} disabled={disabled} onChange={(e) => onChange({ ...node, style: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((s) => <option key={s} value={s}>{t(`ui.v2.style.${s}`)}</option>)}
            </select>
          </div>
        ) : null}
        <div className="switch-row">
          <label htmlFor={`${uid}-d`} className="label">{t('ui.v2.btnDisabled')}</label>
          <Switch id={`${uid}-d`} checked={node.disabled === true} disabled={disabled} onChange={(v) => onChange({ ...node, disabled: v })} />
        </div>
      </div>
    );
  }
  if (node.type === 3) return <p className="help">{t('ui.v2.menuLocked')}</p>;
  return <p className="help">{t('ui.v2.thumbLocked')}</p>;
}

function Block({ node, index, count, nested, allow, disabled, atLimit, onChange, onMove, onRemove, uid }) {
  const { t } = useI18n();
  const kind = kindOf(node);
  const id = `${uid}-${index}`;

  const body = (() => {
    if (kind === 'text') {
      return (
        <div className="field">
          <label htmlFor={`${id}-t`}>{t('ui.v2.content')}</label>
          <textarea id={`${id}-t`} className="input textarea" rows={4} maxLength={4000} value={node.content || ''} disabled={disabled} onChange={(e) => onChange({ ...node, content: e.target.value })} />
          <p className="help">{t('ui.v2.contentHelp')} {t('ui.editor.chars', { n: (node.content || '').length })} / 4000</p>
        </div>
      );
    }
    if (kind === 'separator') {
      return (
        <div className="v2e-sep">
          <div className="switch-row">
            <label htmlFor={`${id}-d`} className="label">{t('ui.v2.divider')}</label>
            <Switch id={`${id}-d`} checked={node.divider !== false} disabled={disabled} onChange={(v) => onChange({ ...node, divider: v })} />
          </div>
          <fieldset className="field fieldset" disabled={disabled}>
            <legend className="label">{t('ui.v2.spacing')}</legend>
            <div className="radio-row">
              {[1, 2].map((s) => (
                <label key={s}><input type="radio" name={`${id}-s`} checked={node.spacing === s} onChange={() => onChange({ ...node, spacing: s })} />{t(s === 1 ? 'ui.v2.spacingSmall' : 'ui.v2.spacingLarge')}</label>
              ))}
            </div>
          </fieldset>
        </div>
      );
    }
    if (kind === 'media') {
      const items = node.items || [];
      const setItem = (i, patch) => onChange({ ...node, items: items.map((it, j) => (j === i ? { ...it, ...patch } : it)) });
      return (
        <div className="v2e-media">
          {items.map((it, i) => (
            <div className="v2e-item" key={i}>
              <div className="field">
                <label htmlFor={`${id}-u${i}`}>{t('ui.v2.url')}</label>
                <input id={`${id}-u${i}`} className="input" type="url" placeholder="https://" value={it?.media?.url || ''} disabled={disabled} onChange={(e) => setItem(i, { media: { url: e.target.value } })} />
              </div>
              <div className="field">
                <label htmlFor={`${id}-a${i}`}>{t('ui.v2.desc')}</label>
                <input id={`${id}-a${i}`} className="input" type="text" maxLength={1024} value={it?.description || ''} disabled={disabled} onChange={(e) => setItem(i, { description: e.target.value })} />
              </div>
              {items.length > 1 ? <button type="button" className="btn text sm danger-text" disabled={disabled} onClick={() => onChange({ ...node, items: items.filter((_, j) => j !== i) })}>{t('ui.v2.removeImage')}</button> : null}
            </div>
          ))}
          <button type="button" className="btn tonal sm" disabled={disabled || items.length >= 10} onClick={() => onChange({ ...node, items: [...items, { media: { url: '' } }] })}><Icon name="plus" size={18} /> {t('ui.v2.addImage')}</button>
        </div>
      );
    }
    if (kind === 'container') {
      const on = node.accent_color != null;
      return (
        <div className="v2e-container">
          <div className="switch-row">
            <label htmlFor={`${id}-ac`} className="label">{t('ui.v2.accentOn')}</label>
            <Switch id={`${id}-ac`} checked={on} disabled={disabled} onChange={(v) => { const { accent_color: _drop, ...rest } = node; onChange(v ? { ...rest, accent_color: 0x5865F2 } : rest); }} />
          </div>
          {on ? (
            <div className="color-row field">
              <input type="color" className="color-input" aria-label={t('ui.v2.accent')} value={toHex(node.accent_color)} disabled={disabled} onChange={(e) => onChange({ ...node, accent_color: parseInt(e.target.value.slice(1), 16) })} />
              <span className="mono">{toHex(node.accent_color)}</span>
            </div>
          ) : null}
          <BlockList list={node.components || []} onList={(components) => onChange({ ...node, components })} allow={allow} nested disabled={disabled} atLimit={atLimit} uid={id} />
          {(node.components || []).length === 0 ? <p className="muted">{t('ui.v2.emptyContainer')}</p> : null}
        </div>
      );
    }
    if (kind === 'row') {
      const buttons = node.components || [];
      const setBtn = (i, patch) => onChange({ ...node, components: buttons.map((b, j) => (j === i ? { ...b, ...patch } : b)) });
      return (
        <div className="v2e-media">
          {buttons.map((b, i) => (
            <div className="v2e-item" key={i}>
              <div className="field">
                <label htmlFor={`${id}-bl${i}`}>{t('ui.v2.btnLabel')}</label>
                <input id={`${id}-bl${i}`} className="input" type="text" maxLength={80} value={b.label || ''} disabled={disabled} onChange={(e) => setBtn(i, { label: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor={`${id}-bu${i}`}>{t('ui.v2.btnUrl')}</label>
                <input id={`${id}-bu${i}`} className="input" type="url" placeholder="https://" value={b.url || ''} disabled={disabled} onChange={(e) => setBtn(i, { url: e.target.value })} />
              </div>
              {buttons.length > 1 ? <button type="button" className="btn text sm danger-text" disabled={disabled} onClick={() => onChange({ ...node, components: buttons.filter((_, j) => j !== i) })}>{t('ui.v2.removeButton')}</button> : null}
            </div>
          ))}
          <button type="button" className="btn tonal sm" disabled={disabled || buttons.length >= 5 || atLimit} onClick={() => onChange({ ...node, components: [...buttons, { type: 2, style: 5, label: '', url: '' }] })}><Icon name="plus" size={18} /> {t('ui.v2.addButton')}</button>
        </div>
      );
    }
    return (
      <div className="v2e-locked">
        <p className="help">{t('ui.v2.lockedBody')}</p>
        <Interactive node={node} onChange={onChange} disabled={disabled} uid={id} />
      </div>
    );
  })();

  const locked = kind === 'locked';
  return (
    <li className={`v2e-block ${kind}`}>
      <div className="v2e-head">
        <strong>{t('ui.v2.block', { n: index + 1 })}: {t(`ui.v2.kind.${kind}`)}</strong>
        <span className="v2e-tools">
          <button type="button" className="btn text sm icon" disabled={disabled || index === 0} onClick={() => onMove(-1)} aria-label={`${t('ui.v2.moveUp')} (${index + 1})`}><Icon name="up" size={18} /></button>
          <button type="button" className="btn text sm icon" disabled={disabled || index === count - 1} onClick={() => onMove(1)} aria-label={`${t('ui.v2.moveDown')} (${index + 1})`}><Icon name="down" size={18} /></button>
          <button type="button" className="btn text sm icon danger-text" disabled={disabled || locked} onClick={onRemove} aria-label={`${t('ui.v2.remove')} (${index + 1})`}><Icon name="trash" size={18} /></button>
        </span>
      </div>
      {body}
    </li>
  );
}

function BlockList({ list, onList, allow, nested, disabled, atLimit, uid }) {
  const { t } = useI18n();
  const kinds = allow.filter((k) => !(nested && k === 'container'));
  return (
    <div className="v2e-list">
      {list.length ? (
        <ol className="v2e-blocks">
          {list.map((node, i) => (
            <Block
              key={i} node={node} index={i} count={list.length} nested={nested} allow={allow} disabled={disabled} atLimit={atLimit} uid={uid}
              onChange={(next) => onList(list.map((n, j) => (j === i ? next : n)))}
              onMove={(d) => onList(move(list, i, d))}
              onRemove={() => onList(list.filter((_, j) => j !== i))}
            />
          ))}
        </ol>
      ) : null}
      <div className="v2e-add" role="group" aria-label={t('ui.v2.add')}>
        {kinds.map((k) => (
          <button key={k} type="button" className="btn tonal sm" disabled={disabled || atLimit} onClick={() => onList([...list, BLANK[k]()])}><Icon name="plus" size={18} /> {t(`ui.v2.kind.${k}`)}</button>
        ))}
      </div>
    </div>
  );
}

/** Nomor blok dan alasan dari path galat seperti `components[2].components[0].content`. */
function problemsOf(errors, path, t) {
  return Object.entries(errors || {})
    .filter(([k]) => k === path || k.startsWith(`${path}[`) || k.startsWith(`${path}.`))
    .map(([k, code]) => {
      const nums = [...k.slice(path.length).matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1]) + 1);
      const where = nums.length ? t('ui.v2.block', { n: nums.join('.') }) : t('ui.v2.title');
      return `${where}: ${t.has(`err.field.${code}`) ? t(`err.field.${code}`) : code}`;
    });
}

export default function V2Editor({ id, spec, value, onChange, errors, path, disabled }) {
  const { t } = useI18n();
  const list = Array.isArray(value) ? value : [];
  const max = spec.max || 40;
  const total = countNodes(list);
  const allow = spec.allow || ['text', 'media', 'separator', 'container'];
  const problems = problemsOf(errors, path, t);
  const kinds = allow.map((k) => t(`ui.v2.kind.${k}`)).join(', ');

  return (
    <div className="v2e" id={id}>
      <p className="help">{t('ui.v2.onlyKinds', { kinds })}</p>
      {problems.length ? (
        <div className="alert bad" role="alert"><strong>{t('ui.v2.problems')}</strong><ul>{problems.map((p) => <li key={p}>{p}</li>)}</ul></div>
      ) : null}
      {list.length === 0 ? <p className="muted">{t('ui.v2.empty')}</p> : null}
      <BlockList list={list} onList={onChange} allow={allow} disabled={disabled} atLimit={total >= max} uid={`${id}-b`} />
      <p className="help">{t('ui.v2.count', { n: total, max })}{total >= max ? ` ${t('ui.v2.limit')}` : ''}</p>
      <h4 className="v2e-preview-title">{t('ui.v2.preview')}</h4>
      <V2Preview value={list} />
      <p className="help">{t('ui.preview.vars')} {t('ui.v2.imgHint')}</p>
    </div>
  );
}
