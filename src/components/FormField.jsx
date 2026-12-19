import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';
import Switch from './Switch.jsx';
import { CategorySelect, ChannelSelect, RoleSelect } from './Selects.jsx';
import V2Editor from './V2Editor.jsx';

export const fallbackValue = (spec) => {
  if (spec.type === 'bool') return false;
  if (['roles', 'channels', 'strings', 'list', 'flags', 'v2'].includes(spec.type)) return [];
  if (spec.nullable) return null;
  if (spec.type === 'enum') return spec.values[0];
  if (spec.type === 'int' || spec.type === 'number') return spec.min ?? 0;
  if (spec.type === 'string' || spec.type === 'text') return '';
  return null;
};

/** Apakah field tampil, berdasarkan `showIf` terhadap nilai draft. */
export function isVisible(spec, draft) {
  const c = spec.showIf;
  if (!c) return true;
  const v = draft[c.key];
  if ('is' in c) return v === c.is;
  if ('in' in c) return c.in.includes(v);
  return true;
}

const toHex = (n) => `#${Number(n ?? 0).toString(16).padStart(6, '0')}`;
const fromHex = (s) => (/^#[0-9a-fA-F]{6}$/.test(s) ? parseInt(s.slice(1), 16) : null);

function StringsInput({ id, value, onChange, spec, describedBy, invalid }) {
  const { t } = useI18n();
  const joined = (value || []).join('\n');
  const [text, setText] = useState(joined);
  useEffect(() => {
    setText((cur) => {
      const norm = cur.split('\n').map((s) => s.trim()).filter(Boolean).join('\n');
      return norm === joined ? cur : joined;
    });
  }, [joined]);
  return (
    <>
      <textarea
        id={id} className="input textarea" rows={Math.min(8, Math.max(3, (value || []).length + 1))} value={text} aria-invalid={invalid || undefined} aria-describedby={describedBy}
        onChange={(e) => { setText(e.target.value); onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean)); }}
      />
      <p className="help">{t('ui.editor.stringsHint')} {t('ui.editor.items', { n: (value || []).length })} / {spec.max}</p>
    </>
  );
}

/** Satu isian form untuk semua tipe field. Path galat memakai `path` (mis. `hubs[0].bitrate`). */
export default function FormField({ mod, spec, value, onChange, errors, resources, path, labelKey, readOnlyAll }) {
  const { t } = useI18n();
  const fpath = path || spec.key;
  const error = errors?.[fpath];
  const tk = labelKey || `f.${mod}.${spec.key}`;
  const id = `fld-${mod}-${fpath.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const readonly = !!spec.readonly || readOnlyAll;
  const label = t.has(`${tk}.label`) ? t(`${tk}.label`) : spec.key;
  const unit = spec.unit ? (t.has(`ui.editor.unit.${spec.unit}`) ? t(`ui.editor.unit.${spec.unit}`) : spec.unit) : null;
  const help = t.has(`${tk}.help`) ? <p className="help" id={`${id}-help`}>{t(`${tk}.help`)}</p> : null;
  const err = error ? <p className="field-error" id={`${id}-err`}>{t.has(`err.field.${error}`) ? t(`err.field.${error}`) : error}</p> : null;
  const locked = readonly ? <p className="help">{t('ui.editor.locked')}</p> : null;
  const describedBy = [help && `${id}-help`, error && `${id}-err`].filter(Boolean).join(' ') || undefined;
  const invalid = !!error;
  const wrap = (control) => <div className="field"><label htmlFor={id}>{label}{unit && !label.includes('(') ? <span className="unit"> ({unit})</span> : null}</label>{control}{help}{locked}{err}</div>;
  const optLabel = (v) => (t.has(`${tk}.${v}`) ? t(`${tk}.${v}`) : v);

  switch (spec.type) {
    case 'bool':
      return (
        <div className="field">
          <div className="switch-row">
            <label htmlFor={id} className="label">{label}</label>
            <Switch id={id} checked={!!value} onChange={onChange} disabled={readonly} aria-describedby={describedBy} />
          </div>
          {help}{locked}{err}
        </div>
      );

    case 'enum':
      return (
        <fieldset className="field fieldset" aria-describedby={describedBy} disabled={readonly}>
          <legend className="label">{label}</legend>
          <div className="radio-row">
            {spec.values.map((v) => (
              <label key={v}><input type="radio" name={id} value={v} checked={value === v} onChange={() => onChange(v)} />{optLabel(v)}</label>
            ))}
          </div>
          {help}{locked}{err}
        </fieldset>
      );

    case 'flags': {
      const on = value || [];
      return (
        <fieldset className="field fieldset" aria-describedby={describedBy} disabled={readonly}>
          <legend className="label">{label}</legend>
          <div className="radio-row">
            {spec.values.map((v) => (
              <label key={v}>
                <input type="checkbox" checked={on.includes(v)} onChange={() => onChange(on.includes(v) ? on.filter((x) => x !== v) : spec.values.filter((x) => x === v || on.includes(x)))} />
                {optLabel(v)}
              </label>
            ))}
          </div>
          {help}{locked}{err}
        </fieldset>
      );
    }

    case 'int':
    case 'number':
      return wrap(
        <input
          id={id} className="input num" type="number" inputMode={spec.type === 'int' ? 'numeric' : 'decimal'} min={spec.min} max={spec.max} step={spec.type === 'int' ? 1 : 'any'}
          value={value ?? ''} disabled={readonly} aria-invalid={invalid || undefined} aria-describedby={describedBy}
          onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))}
        />,
      );

    case 'string':
    case 'url':
      return wrap(
        <input
          id={id} className="input" type={spec.type === 'url' ? 'url' : 'text'} maxLength={spec.max} value={value ?? ''} disabled={readonly}
          aria-invalid={invalid || undefined} aria-describedby={describedBy} placeholder={spec.type === 'url' ? 'https://' : undefined}
          onChange={(e) => onChange(e.target.value === '' && spec.nullable ? null : e.target.value)}
        />,
      );

    case 'text':
      return wrap(
        <>
          <textarea
            id={id} className="input textarea" rows={4} maxLength={spec.max} value={value ?? ''} disabled={readonly} aria-invalid={invalid || undefined} aria-describedby={describedBy}
            onChange={(e) => onChange(e.target.value === '' && spec.nullable ? null : e.target.value)}
          />
          <p className="help">{t('ui.editor.chars', { n: (value || '').length })} / {spec.max}</p>
        </>,
      );

    case 'color':
      return wrap(
        <div className="color-row">
          <input id={id} type="color" className="color-input" value={toHex(value)} disabled={readonly} onChange={(e) => onChange(fromHex(e.target.value))} aria-label={t('ui.editor.color')} />
          <input className="input mono num" type="text" value={value == null ? '' : toHex(value)} placeholder="#RRGGBB" disabled={readonly} aria-label={t('ui.editor.color')} aria-invalid={invalid || undefined}
            onChange={(e) => { const s = e.target.value; if (s === '' && spec.nullable) onChange(null); else { const n = fromHex(s); if (n != null) onChange(n); } }} />
          {spec.nullable && value != null && !readonly ? <button type="button" className="btn text sm" onClick={() => onChange(null)}>{t('ui.picker.clear')}</button> : null}
        </div>,
      );

    case 'strings':
      return wrap(<StringsInput id={id} value={value} onChange={onChange} spec={spec} describedBy={describedBy} invalid={invalid} />);

    case 'channel':
    case 'channels': {
      const Comp = spec.kinds.every((k) => k === 'category') ? CategorySelect : ChannelSelect;
      return wrap(<Comp id={id} resources={resources} spec={spec} value={value} onChange={onChange} describedBy={describedBy} invalid={invalid} disabled={readonly} multiple={spec.type === 'channels'} />);
    }
    case 'role':
    case 'roles':
      return wrap(<RoleSelect id={id} resources={resources} spec={spec} value={value} onChange={onChange} describedBy={describedBy} invalid={invalid} disabled={readonly} multiple={spec.type === 'roles'} />);

    case 'v2':
      return (
        <fieldset className="field fieldset" aria-describedby={describedBy}>
          <legend className="label">{label}</legend>
          {help}
          <V2Editor id={id} spec={spec} value={value} onChange={onChange} errors={errors} path={fpath} disabled={readonly} />
          {locked}{err}
        </fieldset>
      );

    case 'list': {
      const rows = value || [];
      const update = (i, key, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [key]: v } : r)));
      const add = () => onChange([...rows, Object.fromEntries([...(spec.idKey ? [[spec.idKey, null]] : []), ...spec.item.map((f) => [f.key, fallbackValue(f)])])]);
      return (
        <fieldset className="field fieldset list-field">
          <legend className="label">{label} <span className="muted">({rows.length}/{spec.max})</span></legend>
          {help}
          {rows.length === 0 ? <p className="muted">{t('ui.editor.empty')}</p> : null}
          {rows.map((row, i) => (
            <div className="list-row" key={row[spec.idKey] || i}>
              <div className="list-row-head">
                <strong>{t('ui.editor.itemN', { n: i + 1 })}</strong>
                <button type="button" className="btn text sm danger-text" disabled={readonly} onClick={() => onChange(rows.filter((_, j) => j !== i))}>{t('ui.editor.removeItem')}</button>
              </div>
              <div className="list-row-body">
                {spec.item.map((f) => (
                  <FormField
                    key={f.key} mod={mod} spec={f} value={row[f.key]} resources={resources} readOnlyAll={readonly}
                    path={`${fpath}[${i}].${f.key}`} labelKey={`${tk}.${f.key}`}
                    errors={errors} onChange={(v) => update(i, f.key, v)}
                  />
                ))}
              </div>
            </div>
          ))}
          <div><button type="button" className="btn tonal sm" disabled={readonly || rows.length >= spec.max} onClick={add}>{t('ui.editor.addItem')}</button></div>
          {err}
        </fieldset>
      );
    }
    default:
      return null;
  }
}
