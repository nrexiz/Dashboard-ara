import { useMemo } from 'react';
import { useI18n } from '../i18n/index.jsx';
import Picker from './Picker.jsx';
import { dangerLabel } from './roleDanger.js';

const GLYPH = { text: '#', announcement: '!', voice: '♪', stage: '♪', forum: '#', category: '' };

function channelOptions(t, resources, kinds, need) {
  const cats = new Map(resources.channels.filter((c) => c.kind === 'category').map((c) => [c.id, c.name]));
  const ordered = [...resources.channels].filter((c) => kinds.includes(c.kind)).sort((a, b) => {
    const pa = a.kind === 'category' ? a.position : (resources.channels.find((x) => x.id === a.parentId)?.position ?? -1);
    const pb = b.kind === 'category' ? b.position : (resources.channels.find((x) => x.id === b.parentId)?.position ?? -1);
    return pa - pb || a.position - b.position;
  });
  return ordered.map((c) => {
    const blocked = need === 'send' ? !(c.botCanView && c.botCanSend) : need === 'view' ? !c.botCanView : false;
    return {
      id: c.id,
      label: c.name,
      group: c.kind === 'category' ? null : (cats.get(c.parentId) || '-'),
      disabled: blocked,
      hint: blocked ? t('ui.picker.noAccess') : null,
      lead: GLYPH[c.kind] ? <span className="picker-glyph">{GLYPH[c.kind]}</span> : null,
    };
  });
}

/** Pilih channel. `spec.kinds` membatasi jenis, `need` ('send' | 'view' | 'none') menentukan izin bot. */
export function ChannelSelect({ resources, spec, value, onChange, id, describedBy, invalid, multiple, disabled }) {
  const { t } = useI18n();
  const need = spec.need === 'webhook' ? 'view' : spec.need || (spec.kinds.includes('text') || spec.kinds.includes('announcement') ? 'send' : 'view');
  const options = useMemo(() => channelOptions(t, resources, spec.kinds, need), [t, resources, spec.kinds, need]);
  return (
    <Picker
      id={id} options={options} value={value} onChange={onChange} multiple={multiple} max={spec.max} nullable={spec.nullable !== false}
      placeholder={t(multiple ? 'ui.picker.channels' : 'ui.picker.channel')} describedBy={describedBy} invalid={invalid} disabled={disabled}
    />
  );
}

/** Pilih kategori channel (tanpa syarat izin kirim). */
export function CategorySelect({ resources, spec, value, onChange, id, describedBy, invalid, multiple, disabled }) {
  const { t } = useI18n();
  const options = useMemo(() => channelOptions(t, resources, ['category'], 'none'), [t, resources]);
  return (
    <Picker
      id={id} options={options} value={value} onChange={onChange} multiple={multiple} max={spec.max} nullable={spec.nullable !== false}
      placeholder={t(multiple ? 'ui.picker.categories' : 'ui.picker.category')} describedBy={describedBy} invalid={invalid} disabled={disabled}
    />
  );
}

function colorDot(c) {
  const hex = c ? `#${Number(c).toString(16).padStart(6, '0')}` : null;
  return <span className="role-dot" style={hex ? { background: hex } : undefined} />;
}

export function RoleSelect({ resources, spec, value, onChange, id, describedBy, invalid, multiple, disabled }) {
  const { t } = useI18n();
  const options = useMemo(() => [...resources.roles].sort((a, b) => b.position - a.position).map((r) => {
    const locked = !!spec.assignable && !r.assignable;
    const hint = [locked ? t('ui.picker.locked') : null, dangerLabel(r, t)].filter(Boolean).join(' · ') || null;
    return { id: r.id, label: r.name, disabled: locked, hint, lead: colorDot(r.color) };
  }), [t, resources.roles, spec.assignable]);
  return (
    <Picker
      id={id} options={options} value={value} onChange={onChange} multiple={multiple} max={spec.max} nullable={spec.nullable !== false}
      placeholder={t(multiple ? 'ui.picker.roles' : 'ui.picker.role')} describedBy={describedBy} invalid={invalid} disabled={disabled}
      renderChip={(o, rid) => <>{o?.lead}{o?.label ?? rid}</>}
    />
  );
}
