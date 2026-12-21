import { createContext, useContext, useMemo, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';
import { dangerLabel } from './roleDanger.js';
import ColorPicker from './ColorPicker.jsx';
import Icon from './Icon.jsx';
import Switch from './Switch.jsx';
import V2Preview from './V2Preview.jsx';

const KIND_BY_TYPE = { 10: 'text', 12: 'media', 14: 'separator', 17: 'container' };
const RESPONSE_ALLOW = ['text', 'media', 'separator', 'container', 'row'];
const BUILD_KINDS = ['msgrow', 'rolerow', 'select', 'roleselect', 'section'];

/** Konteks editor: apakah komponen interaktif boleh dibuat, daftar role, dan peta respons dari field saudara. */
const V2Ctx = createContext({ build: false, roles: [], btnResp: {}, selResp: {}, setResp: () => {} });

const rid = (bytes) => Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');
const roleOfBtn = (cid) => /^v2_btnrole_(\d{17,20})_/.exec(cid || '')?.[1] || null;
const btnVariant = (b) => (b?.style === 5 ? 'link' : roleOfBtn(b?.custom_id) ? 'role' : String(b?.custom_id || '').startsWith('v2_btn_') ? 'message' : 'other');
const selVariant = (n) => {
  if (n?.type !== 1 || !Array.isArray(n.components) || n.components.length !== 1 || n.components[0]?.type !== 3) return null;
  const cid = String(n.components[0].custom_id || '');
  return cid.startsWith('v2_strselect_') ? 'str' : cid.startsWith('v2_togglerole_') ? 'toggle' : null;
};
const isButtonRow = (n) => n?.type === 1 && Array.isArray(n.components) && n.components.length > 0 && n.components.every((b) => b?.type === 2);
const isSection = (n) => n?.type === 9 && (n.accessory?.type === 2 || n.accessory?.type === 11);
const kindOf = (n) => (isSection(n) ? 'section' : isButtonRow(n) ? 'row' : selVariant(n) ? 'select' : KIND_BY_TYPE[n?.type] || 'locked');
const usableRole = (r) => r.assignable && !r.dangerous && !r.managed;
const BLANK = {
  text: () => ({ type: 10, content: '' }),
  media: () => ({ type: 12, items: [{ media: { url: '' } }] }),
  separator: () => ({ type: 14, divider: true, spacing: 1 }),
  container: () => ({ type: 17, components: [] }),
  section: () => ({ type: 9, components: [{ type: 10, content: '' }], accessory: { type: 2, style: 5, label: '', url: '' } }),
  row: () => ({ type: 1, components: [{ type: 2, style: 5, label: '', url: '' }] }),
  msgrow: () => ({ type: 1, components: [newMessageButton()] }),
  rolerow: (roles) => ({ type: 1, components: [newRoleButton(roles[0]?.id)] }),
  select: () => ({ type: 1, components: [{ type: 3, custom_id: `v2_strselect_${rid(6)}`, placeholder: '', options: [{ label: '', value: `opt_${rid(4)}` }] }] }),
  roleselect: (roles) => ({ type: 1, components: [{ type: 3, custom_id: `v2_togglerole_${rid(6)}`, placeholder: '', options: roles[0] ? [{ label: roles[0].name, value: roles[0].id }] : [] }] }),
};
function newMessageButton() { return { type: 2, style: 1, label: '', custom_id: `v2_btn_${rid(6)}` }; }
function newRoleButton(roleId) { return { type: 2, style: 3, label: '', custom_id: `v2_btnrole_${roleId}_${rid(4)}` }; }
const countNodes = (list) => list.reduce((n, c) => n + 1 + (c?.type === 17 || c?.type === 1 ? countNodes(c.components || []) : 0), 0);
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

function Field({ id, label, children }) {
  return <div className="field"><label htmlFor={id}>{label}</label>{children}</div>;
}

function RoleOptions({ roles, current, exclude = [] }) {
  const { t } = useI18n();
  const list = roles.filter((r) => r.assignable && !r.managed && !exclude.includes(r.id));
  const missing = current && !list.some((r) => r.id === current) ? roles.find((r) => r.id === current) : null;
  return (
    <>
      {missing ? <option value={missing.id}>{missing.name}</option> : null}
      {current && !missing && !list.some((r) => r.id === current) ? <option value={current}>{t('ui.v2.roleGone')}</option> : null}
      {list.map((r) => <option key={r.id} value={r.id} disabled={!usableRole(r) && r.id !== current}>{r.name}{r.dangerous ? ` (${dangerLabel(r, t)})` : ''}</option>)}
    </>
  );
}

/** Peta respons satu tombol atau opsi: daftar blok yang dikirim sebagai pesan ephemeral. */
function ResponseEditor({ nodes, onChange, disabled, uid }) {
  const { t } = useI18n();
  const ctx = useContext(V2Ctx);
  const list = Array.isArray(nodes) ? nodes : [];
  const [open, setOpen] = useState(false);
  const inner = useMemo(() => ({ ...ctx, build: false }), [ctx]);
  return (
    <div className="v2e-resp">
      <button type="button" className="btn text sm" aria-expanded={open} aria-controls={`${uid}-resp`} onClick={() => setOpen((v) => !v)}>
        <Icon name={open ? 'up' : 'down'} size={18} /> {t('ui.v2.response')} ({list.length})
      </button>
      {open ? (
        <div id={`${uid}-resp`} className="v2e-resp-body">
          <p className="help">{t('ui.v2.responseHelp')}</p>
          {list.length === 0 ? <p className="muted">{t('ui.v2.responseEmpty')}</p> : null}
          <V2Ctx.Provider value={inner}>
            <BlockList list={list} onList={onChange} allow={RESPONSE_ALLOW} disabled={disabled} atLimit={countNodes(list) >= 40} uid={`${uid}-r`} />
          </V2Ctx.Provider>
        </div>
      ) : null}
    </div>
  );
}

function ButtonItem({ b, uid, disabled, onChange, onRemove }) {
  const { t } = useI18n();
  const ctx = useContext(V2Ctx);
  const variant = btnVariant(b);
  const set = (patch) => onChange({ ...b, ...patch });
  const roleId = roleOfBtn(b.custom_id);
  return (
    <div className="v2e-item">
      <span className="v2e-badge">{t(`ui.v2.btnKind.${variant}`)}</span>
      <Field id={`${uid}-l`} label={t('ui.v2.btnLabel')}>
        <input id={`${uid}-l`} className="input" type="text" maxLength={80} value={b.label || ''} disabled={disabled} onChange={(e) => set({ label: e.target.value })} />
      </Field>
      {variant === 'link' ? (
        <Field id={`${uid}-u`} label={t('ui.v2.btnUrl')}>
          <input id={`${uid}-u`} className="input" type="url" placeholder="https://" value={b.url || ''} disabled={disabled} onChange={(e) => set({ url: e.target.value })} />
        </Field>
      ) : (
        <>
          {[1, 2, 3, 4].includes(b.style) ? (
            <Field id={`${uid}-s`} label={t('ui.v2.btnStyle')}>
              <select id={`${uid}-s`} className="input" value={b.style} disabled={disabled} onChange={(e) => set({ style: Number(e.target.value) })}>
                {[1, 2, 3, 4].map((s) => <option key={s} value={s}>{t(`ui.v2.style.${s}`)}</option>)}
              </select>
            </Field>
          ) : null}
          <div className="switch-row">
            <label htmlFor={`${uid}-d`} className="label">{t('ui.v2.btnDisabled')}</label>
            <Switch id={`${uid}-d`} checked={b.disabled === true} disabled={disabled} onChange={(v) => set({ disabled: v })} />
          </div>
        </>
      )}
      {variant === 'role' && ctx.build ? (
        <Field id={`${uid}-r`} label={t('ui.v2.role')}>
          <select id={`${uid}-r`} className="input" value={roleId} disabled={disabled} onChange={(e) => set({ custom_id: `v2_btnrole_${e.target.value}_${rid(4)}` })}>
            <RoleOptions roles={ctx.roles} current={roleId} />
          </select>
          <p className="help">{t('ui.v2.roleHint')}</p>
        </Field>
      ) : null}
      {variant === 'message' && ctx.build ? (
        <ResponseEditor uid={uid} nodes={ctx.btnResp[b.custom_id]} disabled={disabled} onChange={(nodes) => ctx.setResp('button_responses', b.custom_id, nodes)} />
      ) : null}
      {variant === 'other' ? <p className="help">{t('ui.v2.thumbLocked')}</p> : null}
      {onRemove ? <button type="button" className="btn text sm danger-text" disabled={disabled} onClick={onRemove}>{t('ui.v2.removeButton')}</button> : null}
    </div>
  );
}

function RowEditor({ node, onChange, disabled, atLimit, id }) {
  const { t } = useI18n();
  const ctx = useContext(V2Ctx);
  const buttons = node.components || [];
  const full = buttons.length >= 5 || atLimit;
  const add = (b) => onChange({ ...node, components: [...buttons, b] });
  const hasRole = ctx.roles.some(usableRole);
  return (
    <div className="v2e-media">
      {buttons.map((b, i) => (
        <ButtonItem
          key={i} b={b} uid={`${id}-b${i}`} disabled={disabled}
          onChange={(next) => onChange({ ...node, components: buttons.map((x, j) => (j === i ? next : x)) })}
          onRemove={buttons.length > 1 ? () => onChange({ ...node, components: buttons.filter((_, j) => j !== i) }) : null}
        />
      ))}
      <div className="v2e-add" role="group" aria-label={t('ui.v2.addButton')}>
        <button type="button" className="btn tonal sm" disabled={disabled || full} onClick={() => add({ type: 2, style: 5, label: '', url: '' })}><Icon name="plus" size={18} /> {t('ui.v2.addLink')}</button>
        {ctx.build ? (
          <>
            <button type="button" className="btn tonal sm" disabled={disabled || full} onClick={() => add(newMessageButton())}><Icon name="plus" size={18} /> {t('ui.v2.addMessage')}</button>
            <button type="button" className="btn tonal sm" disabled={disabled || full || !hasRole} onClick={() => add(newRoleButton(ctx.roles.find(usableRole).id))}><Icon name="plus" size={18} /> {t('ui.v2.addRole')}</button>
          </>
        ) : null}
      </div>
    </div>
  );
}

function SelectEditor({ node, onChange, disabled, id }) {
  const { t } = useI18n();
  const ctx = useContext(V2Ctx);
  const sel = node.components[0];
  const toggle = selVariant(node) === 'toggle';
  const options = sel.options || [];
  const setSel = (patch) => onChange({ ...node, components: [{ ...sel, ...patch }] });
  const setOpt = (i, patch) => setSel({ options: options.map((o, j) => (j === i ? { ...o, ...patch } : o)) });
  const chosen = options.map((o) => o.value);
  const addable = ctx.roles.filter((r) => usableRole(r) && !chosen.includes(r.id));
  return (
    <div className="v2e-media">
      <Field id={`${id}-ph`} label={t('ui.v2.placeholder')}>
        <input id={`${id}-ph`} className="input" type="text" maxLength={150} value={sel.placeholder || ''} disabled={disabled} onChange={(e) => setSel({ placeholder: e.target.value })} />
      </Field>
      {toggle ? <p className="help">{t('ui.v2.roleMenuHint')}</p> : null}
      {options.map((o, i) => (
        <div className="v2e-item" key={o.value}>
          <strong>{t('ui.v2.optionN', { n: i + 1 })}{toggle ? `: ${o.label}` : ''}</strong>
          {toggle ? null : (
            <>
              <Field id={`${id}-ol${i}`} label={t('ui.v2.optLabel')}>
                <input id={`${id}-ol${i}`} className="input" type="text" maxLength={100} value={o.label || ''} disabled={disabled} onChange={(e) => setOpt(i, { label: e.target.value })} />
              </Field>
              <Field id={`${id}-od${i}`} label={t('ui.v2.optDesc')}>
                <input id={`${id}-od${i}`} className="input" type="text" maxLength={100} value={o.description || ''} disabled={disabled} onChange={(e) => setOpt(i, { description: e.target.value })} />
              </Field>
              {ctx.build ? <ResponseEditor uid={`${id}-o${i}`} nodes={ctx.selResp[o.value]} disabled={disabled} onChange={(nodes) => ctx.setResp('select_responses', o.value, nodes)} /> : null}
            </>
          )}
          {options.length > 1 ? <button type="button" className="btn text sm danger-text" disabled={disabled} onClick={() => setSel({ options: options.filter((_, j) => j !== i) })}>{t('ui.v2.removeOption')}</button> : null}
        </div>
      ))}
      <p className="help">{t('ui.v2.optionsCount', { n: options.length })}</p>
      {toggle ? (
        addable.length ? (
          <Field id={`${id}-ar`} label={t('ui.v2.addRoleOption')}>
            <select id={`${id}-ar`} className="input" value="" disabled={disabled || options.length >= 25} onChange={(e) => { const r = ctx.roles.find((x) => x.id === e.target.value); if (r) setSel({ options: [...options, { label: r.name, value: r.id }] }); }}>
              <option value="">{t('ui.v2.pickRole')}</option>
              {ctx.roles.filter((r) => r.assignable && !r.managed && !chosen.includes(r.id)).map((r) => <option key={r.id} value={r.id} disabled={!usableRole(r)}>{r.name}{r.dangerous ? ` (${dangerLabel(r, t)})` : ''}</option>)}
            </select>
          </Field>
        ) : <p className="help">{t('ui.v2.noRoles')}</p>
      ) : (
        <button type="button" className="btn tonal sm" disabled={disabled || options.length >= 25} onClick={() => setSel({ options: [...options, { label: '', value: `opt_${rid(4)}` }] })}><Icon name="plus" size={18} /> {t('ui.v2.addOption')}</button>
      )}
    </div>
  );
}

function SectionEditor({ node, onChange, disabled, id }) {
  const { t } = useI18n();
  const ctx = useContext(V2Ctx);
  const texts = node.components || [];
  const a = node.accessory;
  const variant = a.type === 11 ? 'thumb' : btnVariant(a);
  const roles = ctx.roles.filter(usableRole);
  const make = { link: () => ({ type: 2, style: 5, label: '', url: '' }), message: newMessageButton, role: () => newRoleButton(roles[0]?.id), thumb: () => ({ type: 11, media: { url: '' } }) };
  return (
    <div className="v2e-media">
      {texts.map((c, i) => (
        <Field key={i} id={`${id}-st${i}`} label={t('ui.v2.sectionText')}>
          <textarea id={`${id}-st${i}`} className="input textarea" rows={3} maxLength={4000} value={c.content || ''} disabled={disabled} onChange={(e) => onChange({ ...node, components: texts.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)) })} />
        </Field>
      ))}
      <div className="v2e-add">
        <button type="button" className="btn tonal sm" disabled={disabled || texts.length >= 3} onClick={() => onChange({ ...node, components: [...texts, { type: 10, content: '' }] })}><Icon name="plus" size={18} /> {t('ui.v2.kind.text')}</button>
        {texts.length > 1 ? <button type="button" className="btn text sm danger-text" disabled={disabled} onClick={() => onChange({ ...node, components: texts.slice(0, -1) })}>{t('ui.v2.removeText')}</button> : null}
      </div>
      {ctx.build ? (
        <Field id={`${id}-sa`} label={t('ui.v2.accessory')}>
          <select id={`${id}-sa`} className="input" value={variant} disabled={disabled} onChange={(e) => onChange({ ...node, accessory: make[e.target.value]() })}>
            {['link', 'message', 'role', 'thumb', ...(variant === 'other' ? ['other'] : [])].map((v) => <option key={v} value={v} disabled={v === 'role' && !roles.length}>{t(v === 'thumb' ? 'ui.v2.thumb' : `ui.v2.btnKind.${v}`)}</option>)}
          </select>
        </Field>
      ) : null}
      {a.type === 11 ? (
        <Field id={`${id}-su`} label={t('ui.v2.url')}>
          <input id={`${id}-su`} className="input" type="url" placeholder="https://" value={a.media?.url || ''} disabled={disabled} onChange={(e) => onChange({ ...node, accessory: { ...a, media: { url: e.target.value } } })} />
        </Field>
      ) : <ButtonItem b={a} uid={`${id}-sb`} disabled={disabled} onChange={(next) => onChange({ ...node, accessory: next })} />}
    </div>
  );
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
            <div className="field">
              <ColorPicker id={`${id}-acc`} value={node.accent_color} disabled={disabled} label={t('ui.v2.accent')} onChange={(n) => onChange({ ...node, accent_color: n ?? 0x5865F2 })} />
            </div>
          ) : null}
          <BlockList list={node.components || []} onList={(components) => onChange({ ...node, components })} allow={allow} nested disabled={disabled} atLimit={atLimit} uid={id} />
          {(node.components || []).length === 0 ? <p className="muted">{t('ui.v2.emptyContainer')}</p> : null}
        </div>
      );
    }
    if (kind === 'section') return <SectionEditor node={node} onChange={onChange} disabled={disabled} id={id} />;
    if (kind === 'row') return <RowEditor node={node} onChange={onChange} disabled={disabled} atLimit={atLimit} id={id} />;
    if (kind === 'select') return <SelectEditor node={node} onChange={onChange} disabled={disabled} id={id} />;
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
        <strong>{t('ui.v2.block', { n: index + 1 })}: {t(kind === 'select' ? `ui.v2.kindNew.${selVariant(node) === 'toggle' ? 'roleselect' : 'select'}` : kind === 'section' ? 'ui.v2.kindNew.section' : `ui.v2.kind.${kind}`)}</strong>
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
  const ctx = useContext(V2Ctx);
  const base = allow.filter((k) => !(nested && k === 'container'));
  const kinds = ctx.build && allow.includes('row') ? [...base, ...BUILD_KINDS] : base;
  const needsRole = (k) => (k === 'rolerow' || k === 'roleselect') && !ctx.roles.some(usableRole);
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
          <button key={k} type="button" className="btn tonal sm" disabled={disabled || atLimit || needsRole(k)} onClick={() => onList([...list, BLANK[k](ctx.roles.filter(usableRole))])}><Icon name="plus" size={18} /> {t(BUILD_KINDS.includes(k) ? `ui.v2.kindNew.${k}` : `ui.v2.kind.${k}`)}</button>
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

/** Galat respons (`button_responses.<kunci>[0].content`) sebagai teks pendek. */
function responseProblems(errors, t) {
  return Object.entries(errors || {})
    .filter(([k]) => k.startsWith('button_responses') || k.startsWith('select_responses'))
    .map(([k, code]) => `${t('ui.v2.response')}: ${t.has(`err.field.${code}`) ? t(`err.field.${code}`) : code}${/\[(\d+)\]/.test(k) ? ` (${t('ui.v2.block', { n: Number(/\[(\d+)\]/.exec(k)[1]) + 1 })})` : ''}`);
}

export default function V2Editor({ id, spec, value, onChange, errors, path, disabled, resources, siblings, onSibling }) {
  const { t } = useI18n();
  const list = Array.isArray(value) ? value : [];
  const max = spec.max || 40;
  const total = countNodes(list);
  const allow = spec.allow || ['text', 'media', 'separator', 'container'];
  const problems = [...problemsOf(errors, path, t), ...responseProblems(errors, t)];
  const kinds = allow.map((k) => t(`ui.v2.kind.${k}`)).join(', ');
  const build = spec.build === true && typeof onSibling === 'function';
  const roles = resources?.roles || [];
  const btnResp = siblings?.button_responses || {};
  const selResp = siblings?.select_responses || {};
  const ctx = useMemo(() => ({
    build, roles, btnResp, selResp,
    setResp: (field, key, nodes) => {
      const next = { ...(siblings?.[field] || {}) };
      if (nodes && nodes.length) next[key] = nodes; else delete next[key];
      onSibling?.(field, next);
    },
  }), [build, roles, btnResp, selResp, siblings, onSibling]);

  return (
    <V2Ctx.Provider value={ctx}>
      <div className="v2e" id={id}>
        <p className="help">{t('ui.v2.onlyKinds', { kinds })}</p>
        {build && !roles.some(usableRole) ? <p className="help">{t('ui.v2.noRoles')}</p> : null}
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
    </V2Ctx.Provider>
  );
}
